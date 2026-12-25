// 주인공의 헬멧과 갑옷. 면을 꺾어 만든 판을 뼈마다 붙인다
import * as THREE from 'three';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ex = (x, k) => Math.exp(-x * x / (k * k)), lerp = (a, b, t) => a + (b - a) * t;
// 여러 조각을 하나로
function join(L) { let n = 0; for (const g of L) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const g of L) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return q; }
const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
// 곡면 위의 두께 있는 판: 각도 a0~a1, 위아래 선, 띄우는 거리, 두께
function band(sf, a0, a1, top, bot, off, th, na = 14, nv = 5, pw = 1, soft = 0) {
  const P = [], I = [], w = na + 1, row = o => { const b = P.length / 3; for (let i = 0; i <= nv; i++) for (let j = 0; j <= na; j++) { const a = lerp(a0, a1, j / na), v = (i / nv) ** pw; P.push(...sf(a, lerp(top(a), bot(a), v), o)); } return b; }, A = row(off + th), B = th ? row(off) : 0, q = (a, b, c, d) => I.push(a, c, b, b, c, d);
  for (let i = 0; i < nv; i++) for (let j = 0; j < na; j++) { const k = i * w + j; q(A + k, A + k + 1, A + k + w, A + k + w + 1); if (th) q(B + k + 1, B + k, B + k + w + 1, B + k + w); }
  if (th) { for (let j = 0; j < na; j++) { q(B + j, B + j + 1, A + j, A + j + 1); const k = nv * w + j; q(A + k, A + k + 1, B + k, B + k + 1); } for (let i = 0; i < nv; i++) { const k = i * w, m = k + na; q(B + k, A + k, B + k + w, A + k + w); q(A + m, B + m, A + m + w, B + m + w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); if (soft) { g.computeVertexNormals(); return g.toNonIndexed(); } return flat(g);
}
const tube = (pts, r, n) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return new THREE.TubeGeometry(c, n || pts.length * 2, r, 5).toNonIndexed(); };
const line = (sf, a0, a1, y, off, r, n = 14) => tube(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return sf(a, y(a), off); }), r);
const slab = (pts, d) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: d, bevelEnabled: true, bevelSize: d * .4, bevelThickness: d * .4, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return flat(g); };
const side = (pts, d, x, ry, rz) => slab(pts, d).rotateY(-Math.PI / 2).rotateY(ry).rotateZ(rz).translate(x, 0, 0); // 그림의 가로가 앞, 세로가 위
const c0 = c => () => c;

export function heroGear(H, lime) {
  const M = { a: new THREE.MeshStandardMaterial({ roughness: .30, metalness: .55, side: THREE.DoubleSide }), b: new THREE.MeshStandardMaterial({ roughness: .36, metalness: .62, side: THREE.DoubleSide }), k: new THREE.MeshStandardMaterial({ color: '#07090d', roughness: .7, metalness: .2, side: THREE.DoubleSide }), c: new THREE.MeshStandardMaterial({ roughness: .88, metalness: 0, side: THREE.DoubleSide }), l: lime };
  const U = H.GU = { uD: { value: 0 }, uW: { value: 0 }, uN: { value: 0 }, uT: { value: 0 } };
  for (const k of ['a', 'b', 'c']) { M[k].onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG;uniform float uD,uW,uN,uT;float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float scr(vec2 q,float a,vec2 s,float d){q=mat2(cos(a),-sin(a),sin(a),cos(a))*q*s;vec2 i=floor(q),f=fract(q);float h=gh(i+a*7.);float w=(.08+.15*h)*sin(f.x*3.14);return step(1.-d,h)*(1.-smoothstep(w*.5,w,abs(f.y-.5+(f.x-.5)*.3)));}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec2 gq=vec2(vG.x+vG.z*.8,vG.y+vG.z*.2);float gS=0.,gC=0.;if(uD>.04){float d=uD*.62;gS=max(scr(gq,.7,vec2(8.,46.),d*.40),max(scr(gq,-.9,vec2(6.,37.),d*.32),scr(gq,.15,vec2(10.,64.),d*.22)));float m=smoothstep(.98-uD*.46,1.06-uD*.46,gn(gq*9.+4.));gC=(1.-smoothstep(.0,.034,abs(gn(gq*17.)-.5)))*m;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.075,.065),smoothstep(.45,.9,gn(gq*13.+9.))*uD*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.45,.52),gS*.8);diffuseColor.rgb*=1.-.88*gC;}
diffuseColor.rgb*=1.-.30*uW;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.14,uW*.75);')
    .replace('#include <opaque_fragment>', `if(uW>.03){vec2 b=vec2(atan(vG.x,vG.z+.0001)*.10,vG.y)*85.;vec2 i=floor(b),f=fract(b)-.5;float h=gh(i);vec2 o=(vec2(gh(i+3.1),gh(i+7.7))-.5)*.5;float R=.10+.20*h;float l=length((f-o)*vec2(1.,.8));float be=step(1.-.34*uW,h)*(1.-smoothstep(R*.7,R,l));outgoingLight*=1.-.35*be;outgoingLight+=be*(1.-smoothstep(.0,R*.55,length(f-o-vec2(-.25,.30)*R)))*vec3(.17,.20,.25);float x=b.x*.55,c=floor(x),hc=gh(vec2(c,3.));float y=fract(vG.y*3.2+uT*(.22+.35*hc)+hc*9.);float st=step(.55,hc)*(1.-smoothstep(.0,.16,abs(fract(x)-.5+.12*sin(vG.y*60.+hc*20.))))*smoothstep(.0,.02,y)*(1.-smoothstep(.02,.42,y));outgoingLight+=st*uW*vec3(.10,.13,.17);}
if(uN>.02){vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);outgoingLight=mix(outgoingLight,vec3(.42,.48,.58)*(.55+.45*wn.y),smoothstep(.62,.86,wn.y+.22*(gn(gq*16.)-.5))*uN*.85);}
outgoingLight+=gS*.012;\n#include <opaque_fragment>`).replace('#include <opaque_fragment>', 'outgoingLight+=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),2.6)*vec3(.15,.21,.31)*(.55+.45*normal.y);\n#include <opaque_fragment>'); }; M[k].customProgramCacheKey = () => 'gear'; }
  const parts = [], put = (p, L) => { const g = new THREE.Group(); p.add(g); parts.push(g); for (const k in L) if (L[k].length) g.add(new THREE.Mesh(join(L[k]), M[k])); return g; }, S = [1, -1];
  { /* ---------- 헬멧 ---------- */
    const L = { a: [], b: [], k: [], l: [] };
    // 높이 y, 앞에서 잰 각도 a. 턱으로 갈수록 좁아지고 앞 가운데는 칼등처럼 선다
    const sf = (a, y, o = 0) => { const u = (y - .160) / (y > .160 ? .160 : .215), c = Math.sqrt(Math.max(0, 1 - u * u)), f = Math.max(0, Math.cos(a)), low = ss(.13, .0, y), rx = (.134 - .036 * low * f) * c, rz = (Math.cos(a) > 0 ? .139 - .006 * low : .158) * c, k = (.010 + .010 * low) * ex(a, .20) * Math.min(1, c * 1.6), nx = Math.sin(a), nz = Math.cos(a), oy = y > .16 ? o * u : 0, oh = o * Math.max(.25, c); return [nx * (rx + oh), y + oy, nz * (rz + oh) + k * nz - .022]; };
    const vy = a => .140 + .045 * Math.pow(Math.min(1.25, Math.abs(a)) / 1.02, 1.15), hv = a => .0135 * (1 - .45 * Math.min(1, Math.abs(a) / 1.1) ** 2);
    // 머리통. 앞은 눈빛 바로 위까지, 옆과 뒤는 목까지
    L.a.push(band(sf, -Math.PI, Math.PI, c0(.3199), a => { const s = Math.abs(a); return s < 1.12 ? vy(a) + hv(a) : lerp(vy(1.12) + hv(1.12), .036, ss(1.12, 1.34, s)); }, 0, 0, 72, 22, 2, 1));
    // 턱 가면
    L.b.push(band(sf, -1.22, 1.22, a => vy(a) - hv(a), a => .004 + .040 * ss(.25, 1.22, Math.abs(a)), -.002, .006, 20, 6));
    L.k.push(band(sf, -1.25, 1.25, a => vy(a) + hv(a) + .004, a => vy(a) - hv(a) - .004, -.030, 0, 28, 2)); // 눈 뒤의 어둠
    for (const s of S) { const A = a => s * a;
      L.b.push(band(sf, A(.035), A(1.42), a => .182 + .070 * Math.abs(a) ** 1.1, a => vy(a) + hv(a) + .001 + .012 * ss(.9, 1.42, Math.abs(a)), .002, .011, 9, 2)); // 성난 눈썹
      L.a.push(band(sf, A(.42), A(1.50), a => lerp(.112, .150, (Math.abs(a) - .42) / 1.08), a => lerp(.092, .046, ss(.42, .85, Math.abs(a))) + .070 * ss(1.0, 1.5, Math.abs(a)), .003, .010, 8, 3)); // 광대 판
      L.b.push(band(sf, A(.10), A(.62), a => .262 + .022 * Math.abs(a), a => .200 + .075 * Math.abs(a), .001, .006, 6, 3)); // 이마 판
      L.l.push(line(sf, A(.06), A(1.30), a => .1865 + .070 * Math.abs(a) ** 1.1, .0095, .0019), line(sf, A(.50), A(1.36), a => lerp(.092, .046, ss(.42, .85, Math.abs(a))) + .070 * ss(1.0, 1.5, Math.abs(a)) - .004, .0055, .0016));
      for (let i = 0; i < 3; i++) L.k.push(line(sf, A(.10 + i * .015), A(.36 - i * .05), a => .088 - i * .020 + .022 * Math.abs(a), .0045, .0034, 6)); // 숨구멍
      // 귀: 둥근 판과 뒤로 뻗은 두 날
      const d = new THREE.CylinderGeometry(.034, .040, .016, 8).toNonIndexed(); d.computeVertexNormals(); d.rotateZ(Math.PI / 2).translate(s * .139, .148, -.030); L.b.push(d);
      const fin = (pts, th, x, ry, rz) => side(pts, th, s * x, s * ry, s * rz);
      L.b.push(fin([[.062, .176], [.020, .206], [-.110, .246], [-.330, .338], [-.205, .236], [-.120, .190], [-.050, .168]], .010, .128, -.16, -.10)); L.l.push(fin([[.018, .200], [-.110, .239], [-.300, .322], [-.120, .226], [.010, .190]], .0125, .128, -.16, -.10));
      L.a.push(fin([[-.030, .150], [-.120, .176], [-.262, .216], [-.165, .150], [-.070, .118]], .008, .132, -.10, -.02));
      for (let i = 0; i < 2; i++) { const o = .007 + i * .015, t = .066 - i * .030; L[i ? 'a' : 'b'].push(band(sf, A(1.62), A(Math.PI), c0(t), a => t - .038 - .012 * ex(Math.abs(a) - Math.PI, .5), o, .006, 10, 2)); } } // 목덮개 두 겹
    { const cr = [[.112, .262], [.086, .300], [.020, .338], [-.070, .352], [-.170, .340], [-.275, .282], [-.180, .280], [-.110, .262], [-.02, .300], [.070, .270]]; L.b.push(side(cr, .012, 0, 0, 0)); L.l.push(side([[.082, .297], [.020, .330], [-.070, .344], [-.166, .333], [-.240, .296], [-.166, .324], [-.070, .335], [.020, .322]], .0145, 0, 0, 0)); } // 정수리 볏
    L.b.push(slab([[0, .030], [.022, .056], [.015, .082], [0, .090], [-.015, .082], [-.022, .056]], .007).translate(0, 0, .1345).rotateX(-.02));
    H.helm = put(H.hd, L); }
  { /* ---------- 가슴 ---------- */
    const sf = (a, y, o = 0) => { const c = Math.max(0, Math.cos(a)) ** .38; return [Math.sin(a) * (.172 + o * .6), y, .036 + (.121 + o) * c + .010 * ex(a, .16) - .10 * Math.max(0, y - .36)]; }, L = { a: [], b: [], k: [], l: [] };
    for (const s of S) { const A = a => s * a, bt = a => .182 + .115 * Math.abs(a); L.a.push(band(sf, A(.05), A(1.12), a => .398 + .030 * Math.abs(a), bt, .012, .010, 9, 5)); L.b.push(band(sf, A(.22), A(1.02), a => .390 + .026 * Math.abs(a), a => .278 + .085 * Math.abs(a), .021, .008, 7, 3)); L.l.push(line(sf, A(.055), A(1.10), a => bt(a) + .012, .0235, .0030)); L.a.push(band(sf, A(.03), A(.80), a => .168 + .10 * Math.abs(a), a => .112 + .09 * Math.abs(a), .004, .008, 6, 2)); }
    L.k.push(slab([[0, .245], [.030, .285], [.030, .325], [0, .365], [-.030, .325], [-.030, .285]], .012).translate(0, 0, .186)); L.l.push(slab([[0, .275], [.013, .296], [.013, .316], [0, .338], [-.013, .316], [-.013, .296]], .010).translate(0, 0, .194)); put(H.sp, L); }
  for (const [arm, s] of [[H.aL, 1], [H.aR, -1]]) { /* ---------- 어깨와 팔 ---------- */
    const f = s > 0 ? 1.12 : 1, m = s * Math.PI / 2, L = { a: [], b: [], l: [] }, sf = (a, y, o = 0) => { const c = y > 0 ? Math.sqrt(Math.max(.02, 1 - (y / .118) ** 2)) : 1; return [Math.sin(a) * (.098 * f * c + o) - s * .004, y, Math.cos(a) * (.108 * f * c + o)]; };
    for (let i = 2; i >= 0; i--) { const y = [.092, .022, -.038][i], h = [.092, .072, .070][i], o = .020 - i * .006, sp = 1.32 - i * .10, bt = a => y - h - .034 * Math.max(0, 1 - Math.abs(a - m) / sp) ** 1.2 * (i === 2 ? 1.5 : 1); L[i === 1 ? 'a' : 'b'].push(band(sf, m - sp, m + sp, c0(y), bt, o, .007, 12, 3)); if (i === 2) L.l.push(line(sf, m - sp + .06, m + sp - .06, a => bt(a) + .007, o + .0075, .0024, 16)); }
    put(arm[0], L);
    const B = { a: [], b: [], l: [] }, m2 = s * 2.05, sb = (a, y, o = 0) => { const r = .083 - .055 * Math.max(0, -y - .10); return [Math.sin(a) * (r + o), y, Math.cos(a) * (r + o)]; }; B.a.push(band(sb, m2 - 1.0, m2 + 1.0, a => -.020 + .055 * Math.max(0, 1 - Math.abs(a - m2) / .7), a => -.215 - .018 * Math.cos((a - m2) * 1.5), .002, .008, 9, 4)); B.b.push(band(sb, m2 - .52, m2 + .52, a => -.045 + .03 * Math.cos((a - m2) * 3), c0(-.185), .011, .007, 5, 3)); B.b.push(slab([[.070, -.185], [.150, .020], [.128, -.060], [.105, -.200]], .009).rotateY(s > 0 ? -.48 : Math.PI + .48)); put(arm[1], B); }
  for (const [leg, s] of [[H.lL, 1], [H.lR, -1]]) { /* ---------- 다리 ---------- */
    const L = { a: [], b: [], l: [] }, sf = (a, y, o = 0) => { const r = lerp(.084, .066, ss(-.08, -.34, y)), k = ex(y - .02, .07) * .026; return [Math.sin(a) * (r + o), y, Math.cos(a) * (r + k + o) + .008 * ex(a, .22)]; }; L.a.push(band(sf, -1.15, 1.15, a => -.052 + .02 * Math.abs(a), a => -.345 + .05 * Math.abs(a), .004, .008, 10, 5)); L.b.push(band(sf, -.55, .55, a => -.085 + .05 * Math.abs(a), a => -.30 + .16 * Math.abs(a), .013, .007, 6, 4)); L.b.push(band(sf, -.95, .95, a => .108 - .070 * Math.abs(a), a => -.062 + .050 * Math.abs(a), .008, .010, 8, 4)); put(leg[1], L);
    if (s < 0) { const T = { a: [], b: [], l: [] }, m = s * 1.35, st = (a, y, o = 0) => [Math.sin(a) * (.112 + .02 * Math.max(0, -y) + o), y, Math.cos(a) * (.108 + o)]; for (let i = 1; i >= 0; i--) { const y = [.045, -.060][i], sp = .85, bt = a => y - .125 - .05 * (1 - Math.abs(a - m) / sp); T[i ? 'a' : 'b'].push(band(st, m - sp, m + sp, c0(y), bt, .014 - i * .008, .007, 8, 3)); } put(leg[0], T); } }
  // 뒤로 갈라진 긴 옷자락
  H.tails = S.map(s => { const L = { c: [], l: [] }, sf = (a, y, o = 0) => [s * (.012 + a * (.140 + .055 * -y)), y, -.012 - .050 * (1 - a * a) + .050 * a * a - o - .020 * Math.sin(a * 7) * -y * 1.6], bt = a => -.40 - .20 * Math.max(0, 1 - a) ** .8; L.c.push(band(sf, 0, 1, c0(0), bt, 0, .006, 10, 10, 1, 1)); L.l.push(line(sf, .02, .98, a => bt(a) + .016, .008, .0026, 12)); const g = put(H.hip, L); g.position.set(0, .03, -.108); g.r = .1; return g; });
  H.gearShow = v => { for (const g of parts) g.visible = v; };
  H.gearPaint = (dark, hood) => { const A = new THREE.Color(dark ? '#0e0817' : hood ? hood : '#121924'), B = dark ? new THREE.Color('#2c1a45') : hood ? A.clone().lerp(new THREE.Color('#8b97a8'), .22) : new THREE.Color('#33404f'); M.a.color.copy(A); M.b.color.copy(B); M.c.color.copy(dark ? new THREE.Color('#0b0712') : hood ? A.clone().multiplyScalar(.8) : new THREE.Color('#10151f')); };
}
// 옷자락: 다리에 밀리고 바람에 들린다
export function tailsMove(H, dt, t, sp, st, rs) { H.tails.forEach((g, i) => { const leg = H.pose[i ? 11 : 9], sit = H.pose[14] < -.18 ? .9 : 0, w = Math.max(.07 - leg * .85, .07) + Math.min(sp, 34) * .026 * (st === 'dive' ? 1.6 : 1) + sit, v = w + Math.sin(t * (2 + sp * .5) + i * 1.7) * (.018 + Math.min(sp, 30) * .004); g.r += (Math.min(v, 1.75) - g.r) * (1 - Math.exp(-dt * (v > g.r ? 13 : 5))); g.rotation.x = g.r; g.rotation.z = (i ? -1 : 1) * (.02 + Math.min(sp, 30) * .004); }); }
