// 잠실 타워: 모서리가 둥글고 위로 갈수록 휘어 들며 좁아지는 555m 유리 탑. 꼭대기는 두 장의 껍질로 갈라진다
import * as THREE from 'three';
import { merge, box } from './kit.js';
import { TOP, DKY, THW, TRR } from './seoul.js';
const PI = Math.PI, N = 24, Y0 = 11;
// 둥근 네모 한 바퀴. u 0~4, 정수가 모서리 한가운데
export function sec(h, r, u) {
  const f = Math.floor(u), t = u - f, e = .10, a = f * PI / 2, C = Math.cos(a), S = Math.sin(a); let x, z, nx, nz; if (t < e || t > 1 - e) { const q = t < e ? t / e * PI / 4 : -(1 - t) / e * PI / 4, b = PI / 4 + q; const w = t < e ? a : a + PI / 2, c = Math.cos(w), s = Math.sin(w); nx = Math.cos(b); nz = Math.sin(b); x = h - r + r * nx; z = h - r + r * nz; return [x * c - z * s, x * s + z * c, nx * c - nz * s, nx * s + nz * c]; }
  const k = (t - e) / (1 - 2 * e); x = (h - r) * (1 - 2 * k); z = h; nx = 0; nz = 1; return [x * C - z * S, x * S + z * C, nx * C - nz * S, nx * S + nz * C];
}
const US = []; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) US.push(i + j * .025); for (let j = 0; j < 4; j++) US.push(i + .10 + j * .2); for (let j = 0; j < 4; j++) US.push(i + .90 + j * .025); } US.push(4);
const mesh = () => ({ p: [], n: [], u: [], k: [], i: [] }), geo = m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(m.u, 2)); g.setAttribute('k', new THREE.Float32BufferAttribute(m.k, 1)); g.setIndex(m.i); return g; };
const put = (m, q, y, u, k, s = 1, o = 0) => { m.p.push(q[0] + q[2] * o, y, q[1] + q[3] * o); m.n.push(q[2] * s, .03 * s, q[3] * s); m.u.push(u * N, y); m.k.push(k); return m.k.length - 1; };
function body() {
  const m = mesh(), YS = []; for (let i = 0; i <= 34; i++) YS.push(Y0 + (DKY - 6 - Y0) * i / 34); YS.push(DKY, DKY + 7, TOP.y);
  const w = US.length; for (const y of YS) for (const u of US) put(m, sec(THW(y), TRR(y), u), y, u, 0); for (let j = 0; j < YS.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; m.i.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  // 은빛 세로 살: 건물을 따라 같이 휜다
  for (let f = 0; f < 4; f++) for (let c = 1; c < 12; c++) { const u = f + c / 12, b = m.k.length; for (const y of YS) { const q = sec(THW(y), TRR(y), u), tx = -q[3], tz = q[2]; for (const [a, o, s] of [[-.16, 0, 0], [-.10, .42, 1], [.10, .42, 1], [.16, 0, 0]]) { m.p.push(q[0] + tx * a + q[2] * o, y, q[1] + tz * a + q[3] * o); m.n.push(s ? q[2] : tx * Math.sign(a), 0, s ? q[3] : tz * Math.sign(a)); m.u.push(u * N, y); m.k.push(2); } } for (let j = 0; j < YS.length - 1; j++) if (YS[j] !== DKY) for (let e = 0; e < 3; e++) { const a = b + j * 4 + e; m.i.push(a, a + 1, a + 4, a + 1, a + 5, a + 4, a, a + 4, a + 1, a + 1, a + 4, a + 5); } }
  return m;
}
// 꼭대기 껍질 두 장. 남북으로 틈이 벌어지고, 모서리 아래는 문처럼 뚫려 있다
const TH = 1.1, CR = y => THW(y), tp = v => TOP.y + 52 - 11 * Math.pow(Math.abs(v * 2 - 1), 2.4);
export function crownU(s, v) { const g = .24; return (s > 0 ? 2.5 : .5) + g + (2 - 2 * g) * v; }
function crown(rods) {
  const m = mesh(), nu = 44, nv = 14; for (const s of [-1, 1]) {
    const P = (v, w, o) => { const u = ((crownU(s, v) % 4) + 4) % 4, q0 = sec(CR(TOP.y), 3, u), low = Math.abs(q0[1]) > 11.4 ? TOP.y + 5.2 : TOP.y, y = low + (tp(v) - low) * w, q = sec(CR(y), 3, u); return [q, y, u, o]; };
    for (const [o, sg] of [[0, 1], [-TH, -1]]) { const b = m.k.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [q, y, u] = P(i / nu, j / nv); put(m, q, y, u, sg > 0 ? 1 : 3, sg, o); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; sg > 0 ? m.i.push(a, c, a + 1, a + 1, c, c + 1) : m.i.push(a, a + 1, c, a + 1, c + 1, c); } }
    // 테두리 마감과 안쪽 마름모 뼈대
    const pt = (v, w, o) => { const [q, y] = P(v, w); return new THREE.Vector3(q[0] + q[2] * o, y, q[1] + q[3] * o); }; for (let i = 0; i < nu; i++) { rods.push([pt(i / nu, 1, -.5), pt((i + 1) / nu, 1, -.5), .62, '#c9d0d8'], [pt(i / nu, 1, -.5).setY(pt(i / nu, 1, 0).y + .6), pt((i + 1) / nu, 1, -.5).setY(pt((i + 1) / nu, 1, 0).y + .6), .12, [2.0, 2.3, 2.7]], [pt(i / nu, 0, -.5), pt((i + 1) / nu, 0, -.5), .55, '#8d959f']); } for (const v of [0, 1]) for (let j = 0; j < 10; j++) rods.push([pt(v, j / 10, -.5), pt(v, (j + 1) / 10, -.5), .62, '#c9d0d8'], [pt(v, j / 10, -1.2), pt(v, (j + 1) / 10, -1.2), .10, [1.9, 2.2, 2.7]]);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { const a = i / 11, b = (i + 1) / 11, c = (a + b) / 2, y0 = j / 5, y1 = (j + 1) / 5; rods.push([pt(a, y0, -1.5), pt(c, y1, -1.5), .13, '#aeb6c0'], [pt(b, y0, -1.5), pt(c, y1, -1.5), .13, '#aeb6c0'], [pt(c, y1, -1.5), pt(Math.min(1, c + 1 / 11), y1, -1.5), .09, j % 2 ? '#aeb6c0' : [.8, 1.0, 1.35]]); }
    for (const v of [.115, .885]) { const q = P(v, 0)[0]; rods.push([new THREE.Vector3(q[0] - q[2] * .5, TOP.y - .4, q[1] - q[3] * .5), new THREE.Vector3(q[0] - q[2] * .5, TOP.y + 5.6, q[1] - q[3] * .5), .5, '#c9d0d8']); }
  } return m;
}
const UP = new THREE.Vector3(0, 1, 0), rod = (a, b, r) => { const D = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, D.length(), r > .3 ? 7 : 5, 1); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
export function towerMat(SKY) {
  return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'attribute float k;varying float vK;varying vec2 vU;varying vec3 vN,vW;void main(){vK=k;vU=uv;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: SKY + `varying float vK;varying vec2 vU;varying vec3 vN,vW;void main(){vec3 N=normalize(vN),D=vW-cameraPosition;float l=length(D);vec3 V=D/l,R=reflect(V,N);float pw=pwr(vec2(${TOP.x}.,${TOP.z}.)),Y=vW.y;float fr=.07+.93*pow(clamp(1.-abs(dot(V,N)),0.,1.),4.);vec3 moon=normalize(vec3(-.46,.55,.79));float up=smoothstep(330.,${TOP.y + 52}.,Y);
      vec3 c;vec3 rf=haze(vec3(R.x,abs(R.y)*.6+.02,R.z));if(vK>1.5&&vK<2.5){c=vec3(.52,.58,.66)*(vec3(.040,.052,.080)+vec3(.13,.15,.20)*max(dot(N,moon),0.))+rf*.35;c+=pw*(vec3(.62,.72,.92)*up*up*.15+vec3(.62,.42,.22)*exp(-(Y-11.)*.045)*.42);}
      else{vec2 g=vec2(vU.x,Y/4.),id=floor(g),f=fract(g),fw=fwidth(g)+1e-3;float far=smoothstep(.35,1.1,max(fw.x,fw.y));float band=step(mod(id.y,21.),1.5);
        float zn=floor((id.x+floor(h21(vec2(id.y,3.))*9.))/5.),fl=h21(vec2(id.y,11.));float dens=mix(.56,.36,smoothstep(40.,430.,Y))*(.50+.75*fl);float on=step(h21(vec2(zn,id.y)+5.),dens);
        vec3 lc=mix(vec3(1.,.80,.56),vec3(.86,.94,1.),step(.45,h21(vec2(zn*1.7+3.,floor(id.y/3.)))));float br=(.62+.38*h21(id+.5))*(.34+.92*smoothstep(.30,.96,f.y));
        float sp=1.-smoothstep(.20,.20+fw.y,f.y),mu=1.-smoothstep(.045,.045+fw.x,min(f.x,1.-f.x));vec3 gl=vec3(.020,.032,.052)+rf*vec3(.50,.64,.82)*(1.3+.9*fr)+vec3(.05,.065,.09)*max(dot(N,moon),0.);
        vec3 li=lc*on*br*.40;li=mix(li,lc*mix(on*.20,dens*.17,smoothstep(1.,3.2,max(fw.x,fw.y)*2.)),far);if(vK<.5&&far<.9){float nr=1.-smoothstep(.10,.45,max(fw.x,fw.y)),h=h21(id+31.);float cl=smoothstep(.80,.83,f.y)*(1.-smoothstep(.87,.90,f.y))*step(.18,f.x)*step(f.x,.82);li+=lc*on*cl*.55*nr;float dk=step(f.y,.22+.20*h)*step(.10,f.x)*step(f.x,.12+.75*fract(h*7.));float ps=step(length((f-vec2(.25+.5*fract(h*13.),.52))/vec2(.055,.040)),1.)+step(abs(f.x-.25-.5*fract(h*13.)),.09)*step(f.y,.47);li*=1.-nr*(.62*dk+.70*min(ps,1.)*step(.72,h));li*=1.-nr*.45*step(fract(h*5.),.30)*step(.5+.4*fract(h*3.),f.y);}li*=(1.-sp*(1.-far)*.93)*(1.-mu*(1.-far)*.6);c=gl*(1.-.35*sp*(1.-far))+li*pw;
        if(vK<.5&&band>.5){float lv=smoothstep(.2,.5,abs(fract(g.y*7.)-.5));c=mix(gl*.7,gl*.4,lv*(1.-far))+pw*vec3(.30,.42,.62)*(.10+.5*exp(-abs(fract(Y/84.)*84.-4.)*3.));}
        float q=fract(vU.x/${N}.+.5)-.5;float cn=floor(vU.x/${N}.+.5);if(vK<.5&&mod(cn,2.)<.5){float s=abs(q)*46.;c=mix(c,vec3(.010,.014,.022)+pw*vec3(.55,.72,1.)*exp(-s*s*9.)*.55,smoothstep(1.1,.8,s));}
        if(vK>.5){float y2=vK>2.?1.:0.;vec3 w1=mix(vec3(.60,.74,1.),vec3(.80,.62,1.),.5+.5*sin(uT*.11));c=gl*.9+pw*w1*(.10+.34*exp(-(Y-${TOP.y}.)*.05)+.16*y2)*(1.-.55*mu*(1.-far))*(1.-.5*sp*(1.-far))+pw*vec3(.9,.95,1.)*(1.-smoothstep(.03,.03+fw.y,abs(f.y-.6)))*.14*(1.-far);}
        c+=pw*vec3(.30,.36,.48)*up*up*.16;}
      vec3 w2=cameraPosition+D*mix(1.,.42,smoothstep(150.,500.,l));gl_FragColor=vec4(fog(c,w2,cameraPosition),1.);}` });
}
export function tower() { // [유리 몸통, 뼈대와 바닥]
  const rods = [], a = body(), b = crown(rods), o = a.k.length; for (const k of ['p', 'n', 'u', 'k']) for (const v of b[k]) a[k].push(v); for (const v of b.i) a.i.push(v + o); const G = rods.map(([p, q, r, c]) => [rod(p, q, r), c]), T = TOP.y, B = [.95, 1.25, 1.7];
  G.push([box(32, .5, 32, 0, T - .25, 0), '#39414d'], [box(34.0, .4, 34.0, 0, DKY + 7.5, 0), '#39414d']); for (const y of [DKY + 7.6]) { const w = THW(y); for (const e of [-1, 1]) G.push([box(w * 2 - 2.6, .34, .3, 0, y, e * (w + .12)), B], [box(.3, .34, w * 2 - 2.6, e * (w + .12), y, 0), B]); }
  for (const e of [-1, 1]) G.push([box(15, .9, .25, 0, T + .45, e * 15.6), '#46505e'], [box(15, .06, .1, 0, T + .95, e * 15.6), B]);
  // 1층 위 처마
  G.push([box(64, .7, 64, 0, Y0 + .1, 0), '#4a525e']); for (const e of [-1, 1]) G.push([box(64.2, .16, .2, 0, Y0 + .1, e * 32), [1.7, 1.45, 1.0]], [box(.2, .16, 64.2, e * 32, Y0 + .1, 0), [1.7, 1.45, 1.0]]);
  return [geo(a).translate(TOP.x, 0, TOP.z), merge(G).translate(TOP.x, 0, TOP.z)];
}
