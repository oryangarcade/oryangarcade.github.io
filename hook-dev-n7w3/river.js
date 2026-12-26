// 한강: 도로보다 9m 아래를 흐르는 물, 돌 강둑, 물가 산책로
import * as THREE from 'three';
import { merge } from './kit.js';
import { WL, BANK, LEDGE } from './seoul.js';
export function riverMat(SKY) {
  return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: SKY + `varying vec3 vW;
    float hh(vec2 p,float f){float a=vn(p*.16+vec2(uT*.22,uT*.05))*1.5+vn(p*mat2(.8,-.6,.6,.8)*.43+vec2(-uT*.30,uT*.24))*.62;if(f>.02)a+=f*(vn(p*mat2(.6,.8,-.8,.6)*1.25+vec2(uT*.7,-uT*.4))*.20+vn(p*3.1+vec2(-uT*.9,uT*1.1))*.065);return a;}
    float bankD(vec2 p){float o=min(p.y+1092.,-748.-p.y);vec2 q=abs(p-vec2(644.,-920.))-vec2(196.,104.);float i=length(max(q,0.))+min(max(q.x,q.y),0.);return min(o,i);}
    void main(){vec2 p=vW.xz;vec3 dv=vW-cameraPosition;float l=length(dv);vec3 V=dv/l;float f=smoothstep(130.,18.,l),e=.12+l*.0035;
      float h=hh(p,f),hx=hh(p+vec2(e,0.),f),hz=hh(p+vec2(0.,e),f);float am=.55/(1.+l*l*.000035);vec3 N=normalize(vec3(-(hx-h)/e*am,1.,-(hz-h)/e*am));
      float pw=pwr(p),ct=max(dot(-V,N),0.),F=.025+.975*pow(1.-ct,5.);vec3 R=reflect(V,N);R.y=abs(R.y)+.01;R=normalize(R);
      vec3 c=mix(vec3(.004,.013,.020),vec3(.010,.034,.040),smoothstep(.9,1.7,h));                       // 깊은 물과 물마루
      vec3 rf=haze(vec3(R.x,R.y*.8,R.z))*1.55;                                                          // 비친 하늘
      float az=atan(R.x,R.z)*34.,el=R.y;vec2 ce=vec2(floor(az),floor(el*26.));float w=step(.50,h21(vec2(ce.x,3.)))*(.35+.65*h21(ce+7.))*smoothstep(.42,.03,el)*smoothstep(.0,.25,fract(az))*smoothstep(1.,.75,fract(az));
      vec3 lc=mix(vec3(1.,.62,.28),mix(vec3(.35,.72,1.),vec3(1.,.28,.30),step(.82,h21(vec2(ce.x,2.)))),step(.62,h21(vec2(ce.x,5.))));rf+=pw*lc*w*mix(.34,.62,smoothstep(8.,60.,l));       // 길게 늘어진 건물 불빛
      c=mix(c,rf,F);vec3 moon=normalize(vec3(-.46,.55,.79));float ms=max(dot(R,moon),0.);c+=vec3(.75,.85,1.)*(pow(ms,420.)*mix(.9,2.4,smoothstep(8.,70.,l))+pow(ms,40.)*.05)*(1.-.6*uWx.x);  // 달빛 윤슬
      float bd=bankD(p)-3.6,fo=smoothstep(1.9,.0,bd+(vn(p*.9+uT*.25)-.5)*1.7+sin(uT*.8+p.x*.07+p.y*.05)*.35);                                                     // 강둑에 부딪는 물거품
      vec2 bq=vec2(mod(p.x-92.+138.,276.)-138.,mod(p.y,46.)-23.);float pr=length(vec2((abs(bq.x)-7.2)*.8,bq.y))-2.0,wk=smoothstep(1.5,.0,pr+(vn(p*1.6+uT*.5)-.5)*1.3);       // 교각을 도는 물살
      float ft=max(fo,wk)*smoothstep(.40,.66,vn(p*2.3+uT*.3)*.6+vn(p*6.1-uT*.4)*.4)*smoothstep(240.,60.,l);c=mix(c,vec3(.15,.18,.20)*(.5+pw),ft*.85);
      float cr=smoothstep(1.62,1.95,h)*smoothstep(.55,.8,vn(p*2.6+uT*.6))*smoothstep(140.,30.,l);c+=vec3(.10,.13,.15)*cr;                                          // 잔 물마루
      if(l<46.){vec2 g=floor(p/1.1),q=fract(p/1.1)-.5;float s=h21(g),t=fract(uT*.9+s*7.);q-=(vec2(h21(g+3.),h21(g+9.))-.5)*.4;float d=length(q);c+=vec3(.16,.20,.24)*smoothstep(.035,.0,abs(d-t*.34))*(1.-t)*step(.62,s)*smoothstep(46.,14.,l);} // 빗방울 고리
      float rb=smoothstep(26.,4.,abs(p.x-92.))*smoothstep(-1100.,-1085.,p.y)*smoothstep(-840.,-855.,p.y);if(rb>0.){float hu=fract(p.y*.0105+uT*.045);vec3 rc=clamp(abs(mod(hu*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);c+=mix(vec3(1.),rc,.75)*rb*pw*(.05+.22*F+.10*smoothstep(1.2,1.8,h));}
      gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}` });
}
export class River {
  constructor(g, M, SKY, mat) {
    const w = this.w = new THREE.Mesh(new THREE.PlaneGeometry(9000, 372).rotateX(-Math.PI / 2), M(riverMat(SKY))); w.position.set(0, WL, -920); w.frustumCulled = false; w.renderOrder = 2; g.add(w);
    // 강둑: 돌벽, 난간 받침, 산책로와 낮은 불
    const cell = {}; const B = (x, y, z, a, b, c, col) => (cell[Math.floor(x / 368) + ',' + (z < -920 ? 0 : 1)] ||= []).push([{ bx: [a, b, c, x, y, z, 0] }, col]);
    for (const [ax, c, s, a, b] of BANK) for (let q = a; q < b; q += 23) { const L = Math.min(23, b - q), m = q + L / 2, P = (o, y, W, H, l, col, d = 0) => ax ? B(m + d, y, c + s * o, l, H, W, col) : B(c + s * o, y, m + d, W, H, l, col);
      P(-.5, WL / 2 - 1, 1, -WL + 2, L, '#8b857a'); P(-.35, -.35, 1.5, .5, L, '#a39d92'); P(.12, WL + 3.6, .3, .35, L, '#6f6a61'); for (let k = 0; k < 3; k++) P(.12, WL / 2 - 1, .5, -WL + 2, .8, '#7a7469', -L / 2 + (k + .5) * L / 3);
      P(LEDGE / 2, WL + .1, LEDGE, 1.2, L, '#77726a'); P(LEDGE / 2 + .1, WL + .72, LEDGE - .5, .06, L, '#96655a'); P(LEDGE - .12, WL + .74, .22, .14, L, '#a39d92'); P(.42, WL + 1.0, .06, .07, L - 1.5, [1.6, 1.0, .45]); for (let k = 0; k < 2; k++) P(LEDGE - .3, WL + 1.0, .16, .55, .16, '#3b4048', -L / 4 + k * L / 2);
      if ((q / 23 | 0) % 2 === 0) { P(1.1, WL + .95, .5, .1, 2.0, '#7a5638'); P(1.1, WL + .8, .4, .3, .12, '#3b4048', -.8); P(1.1, WL + .8, .4, .3, .12, '#3b4048', .8); } }
    this.b = Object.values(cell).map(p => { const m = new THREE.Mesh(merge(p), mat); m.matrixAutoUpdate = false; g.add(m); return m; });
  }
  update(x) { this.w.position.x = Math.round(x / 92) * 92; }
}
