// 먼 도시: 가까운 칸 바깥의 건물도 서울 끝까지 보이게 한다. 한 번만 만들고, 가까운 칸은 셰이더에서 접는다
import * as THREE from 'three';
import { block, P } from './city.js';
const X0 = -26, X1 = 25, Z0 = -20, Z1 = 9, MAX = 15000;
export const farMat = SKY => new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3(0, 0, 38) } },
  vertexShader: 'attribute vec4 aA;uniform vec3 uC;varying vec3 vL,vN,vW;flat varying vec3 vS;flat varying vec4 vA;void main(){vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);vec2 c=floor(o.xz/92.)-uC.xy;if(dot(c,c)<=uC.z){gl_Position=vec4(2.,2.,2.,1.);return;}vS=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);vA=aA;vN=normal;vL=(position+.5)*vS;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: SKY + `varying vec3 vL,vN,vW;flat varying vec3 vS;flat varying vec4 vA;void main(){vec3 D=vW-cameraPosition;float l=length(D),sd=vA.x,st=vA.y;float pw=pwr(vW.xz+vN.xz*-1.5);vec3 moon=normalize(vec3(-.46,.55,.79));vec3 c;bool apt=st>5.5,low=st>3.5&&!apt;vec3 base=apt?vec3(.50,.48,.45):mix(vec3(.17,.18,.21),vec3(.26,.21,.18),fract(sd*7.3));
    vec3 amb=vec3(.020,.028,.046)+vec3(.055,.072,.10)*max(dot(vN,moon),0.)+vec3(.19,.105,.048)*exp(-vW.y*.055)*pw;
    if(abs(vN.y)<.5){bool xf=abs(vN.x)>.5;float u=xf?vL.z:vL.x;vec2 cs=vec2(6.4,3.6),g=vec2(u,vW.y)/cs,id=floor(g),f=fract(g),fw=fwidth(g)+1e-4;float far=smoothstep(.30,1.0,max(fw.x,fw.y));bool side=apt&&(xf?vS.z<vS.x:vS.x<vS.z);
      float dn=apt?.46:(low?.40:.26*(.45+1.1*fract(sd*13.7))+.22*step(.80,h21(vec2(id.y,sd*77.))));if(side)dn=.0;float s=sd*917.+(xf?3.:7.);float on=step(h21(id+s),dn),b=.45+.55*h21(id+s+5.);float wi=smoothstep(.06,.12,f.x)*(1.-smoothstep(.88,.94,f.x))*smoothstep(.20,.28,f.y)*(1.-smoothstep(.78,.86,f.y));
      // 아주 멀면 창 묶음 단위로 뭉쳐서 반짝이는 점처럼 남긴다
      vec2 g2=vec2(u/13.,vW.y/9.),i2=floor(g2),f2=fract(g2);vec3 lc=mix(vec3(1.,.70,.40),vec3(.80,.90,1.),step(.62,h21(vec2(floor(id.x*.5),id.y)+s*.3))),l2=mix(vec3(1.,.72,.44),vec3(.80,.90,1.),step(.66,h21(i2+s)));
      float o2=step(h21(i2+s*1.3),dn*1.5)*(1.-smoothstep(.25,.5,abs(f2.x-.5)))*(1.-smoothstep(.25,.5,abs(f2.y-.5)));c=base*amb*.8+mix(lc*on*b*wi*.50,l2*o2*.36+l2*dn*.05,far)*pw;float top=vS.y-vL.y;if(vA.w>.5){vec3 cc=fract(sd*5.1)<.5?vec3(.95,.62,.30):fract(sd*5.1)<.8?vec3(.35,.72,1.):vec3(1.,.28,.22);c+=pw*cc*(1.1*(1.-smoothstep(.5,4.,top))+.18*exp(-max(top-1.6,0.)*.2));}}
    else{c=base*(amb+vec3(.030,.040,.060))*.9;vec2 q=min(vL.xz,vS.xz-vL.xz);c+=vec3(.35,.24,.13)*exp(-max(min(q.x,q.y),0.)*.5)*.12*pw;}
    vec3 w2=cameraPosition+D*mix(1.,.62,smoothstep(300.,900.,l));gl_FragColor=vec4(fog(c,w2,cameraPosition),1.);}` });
export class Far {
  constructor(world, SKY, M, R) {
    const g = new THREE.BoxGeometry(1, 1, 1); this.A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); g.setAttribute('aA', this.A); this.mt = M(farMat(SKY)); const m = this.m = new THREE.InstancedMesh(g, this.mt, MAX); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 1; world.g.add(m); this.R = R * R + 2; this.n = 0; this.done = false; this.L = null;
  }
  // 한 프레임에 조금씩 만든다. 지금 자리에서 가까운 칸부터
  step(cx, cz, ms = 1.2) {
    this.mt.uniforms.uC.value.set(cx, cz, this.R); if (this.done) return; if (!this.L) { this.L = []; for (let i = X0; i <= X1; i++) for (let j = Z0; j <= Z1; j++) this.L.push([i, j, (i - cx) ** 2 + (j - cz) ** 2]); this.L.sort((a, b) => b[2] - a[2]); }
    const t0 = performance.now(), a = this.m.instanceMatrix.array, n0 = this.n; while (this.L.length && performance.now() - t0 < ms) { const q = this.L.pop(), B = block(q[0], q[1]); for (const o of B.boxes) { if (o.kind !== 0 || this.n >= MAX) continue; const k = this.n * 16; a.fill(0, k, k + 16); a[k] = o.x1 - o.x0; a[k + 5] = o.y1 - o.y0; a[k + 10] = o.z1 - o.z0; a[k + 12] = (o.x0 + o.x1) / 2; a[k + 13] = (o.y0 + o.y1) / 2; a[k + 14] = (o.z0 + o.z1) / 2; a[k + 15] = 1; this.A.array.set([o.seed, o.style, o.kind, o.crown], this.n * 4); this.n++; } }
    if (this.n > n0) { const u = (t, s) => { t.addUpdateRange(n0 * s, (this.n - n0) * s); t.needsUpdate = true; }; u(this.m.instanceMatrix, 16); u(this.A, 4); this.m.count = this.n; } if (!this.L.length) this.done = true;
  }
}
