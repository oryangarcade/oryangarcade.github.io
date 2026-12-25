// 적의 머리: 에워싸고, 뒤를 노리고, 서로 지키고, 겁먹으면 물러난다. 화면과 무관하다
import { ray } from './city.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random, PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = a => a[rnd() * a.length | 0];
const BIG = e => e.type === 'heavy' || e.type === 'boss' || e.type === 'iron' || e.hero;
const SAY = { flank: ['뒤로 돌아!', '양쪽에서 가자!', '등이 비었다!'], pair: ['같이 간다!', '지금이야!', '하나, 둘!'], toss: ['올라타!', '날려 줄게!', '받아라!'], cross: ['엇갈려!', '양쪽 다 베어!'], bash: ['같이 밀어!', '방패 붙여!'], volley: ['같이 쏴!', '셋에 쏜다!'], nogun: ['내 총!', '총이 없어!'], cover: ['내 뒤에 있어!', '쏴, 내가 막을게!'], back: ['잠깐, 뭐야 저거', '거리 벌려!', '섣불리 붙지 마!'], fear: ['난 못 해!', '이건 말이 다르잖아!', '도, 도망쳐!'], boss: ['대장이 졌다!', '형님이...!'], see: ['거기 누구야!', '저기다! 갈고리다!', '침입자!'], hm: ['...뭐지?', '방금 무슨 소리', '거기 누구 있어?'] };
export class Brain {
  constructor(o) { Object.assign(this, o); this.t = 0; this.n0 = 0; this.fled = 0; this.barkT = 0; this.awe = 0; this.pairT = 6; this.dt = 0; }
  bark(e, k, p = 1) { if (this.barkT > 0 || rnd() > p) return; this.barkT = 2.6; this.say?.(e, pick(SAY[k])); }
  // 한 프레임에 한 번: 자리 나누기, 사기
  plan(dt) {
    const C = this.C, P = this.P.p; this.dt = dt; this.barkT -= dt; this.awe -= dt; this.pairT -= dt; const L = C.E.filter(e => !e.dead && e.arena && e.type !== 'drone' && !e.un && !e.land); if (!L.length) { this.n0 = 0; this.fled = 0; this.big = null; return; } if (L.length > this.n0) this.n0 = L.length;
    const big = L.find(e => e.type === 'boss' || e.type === 'heavy' || e.hero); if (big) this.big = big; else if (this.big && this.big.dead) { this.big = null; const w = L.filter(e => !BIG(e)); if (w.length && L.length < 4) { this.bark(w[0], 'boss'); for (const e of w) if (rnd() < .45) this.scare(e); } }
    if (this.tm) this.toss(dt); if ((this.teamT = (this.teamT ?? 7) - dt) < 0) { this.teamT = 1; this.team(L); } if ((this.t -= dt) > 0) return; this.t = .55; const M = L.filter(e => ['goon', 'fast', 'shield', 'heavy'].includes(e.type) && !e.obj && !e.fear), hv = this.look ? this.look.yaw : 0;
    // 자리: 앞의 한둘은 정면을 붙잡고, 나머지는 옆과 뒤로 돈다
    M.sort((a, b) => a.id - b.id); const n = M.length, free = M.map((e, i) => ({ e, a: Math.atan2(e.p.x - P.x, e.p.z - P.z) })), slots = Array.from({ length: n }, (_, i) => hv + (i % 2 ? (i + 1) / 2 : -i / 2) * 2 * PI / Math.max(3, n));
    for (const s of slots) { let b = -1, q = 9; free.forEach((f, i) => { const d = Math.abs(wrap(f.a - s)) + (f.e.type === 'fast' ? (Math.abs(wrap(s - hv)) > 1.8 ? -.7 : .4) : 0); if (d < q) { q = d; b = i; } }); if (b >= 0) { const f = free.splice(b, 1)[0]; if (f.e.slot !== undefined && Math.abs(wrap(f.e.slot - s)) > 1.2 && Math.abs(wrap(s - hv)) > 2) this.bark(f.e, 'flank', .35); f.e.slot = s; } }
    // 방패는 총 든 동료 앞에 선다
    const G = L.filter(e => e.type === 'gun'), S = L.filter(e => e.type === 'shield' && e.shield); S.forEach((s, i) => { const g = G[i]; if (g && hyp(g.p.x - P.x, g.p.z - P.z) > 5) { if (s.guard !== g) this.bark(s, 'cover', .5); s.guard = g; } else s.guard = null; });
    // 겁: 절반 넘게 쓰러지고 혼자 남으면 달아나기도 한다
    if (this.n0 > 3 && L.length <= Math.ceil(this.n0 * .34) && this.fled < 2) for (const e of L) if (!BIG(e) && !e.fear && e.st === 'move' && (e.hp < e.max * .6 || L.length === 1) && !e.chk) { e.chk = 1; if (rnd() < (e.type === 'shield' ? .25 : .5)) { this.scare(e); break; } }
  }
  /* ---------- 같이 쓰는 기술 ---------- */
  team(L) {
    const C = this.C, P = this.P.p, D = e => hyp(e.p.x - P.x, e.p.z - P.z), F = L.filter(e => e.st === 'move' && !e.fear && !e.obj && !e.hos && !e.tm && !e.hj && Math.abs(e.p.y - P.y) < 3), O = []; if (C.dead || C.act > 0 || C.duo || C.g) return;
    const H = F.find(e => e.type === 'heavy' && D(e) > 4.5 && D(e) < 16), G = H && F.find(e => (e.type === 'goon' || e.type === 'fast') && !e.mod && hyp(e.p.x - H.p.x, e.p.z - H.p.z) < 8); if (G) O.push('toss'); const X = F.filter(e => e.type === 'fast' && D(e) > 3 && D(e) < 14); if (X.length > 1) O.push('cross'); const S = F.filter(e => e.type === 'shield' && e.shield && D(e) < 12); if (S.length > 1) O.push('bash'); const U = F.filter(e => e.type === 'gun' && !e.noGun && D(e) < 40); if (U.length > 1) O.push('volley');
    if (!O.length) return; const k = pick(O); this.teamT = 9 + rnd() * 5; this.pairT = Math.max(this.pairT, 4); this.barkT = 0; C.tok = 1.6;
    if (k === 'toss') { this.tm = { H, G, t: 0, x: G.p.x, y: G.p.y, z: G.p.z }; H.tm = G.tm = 1; C.set(H, 'wind'); C.set(G, 'leap'); G.land = 0; this.bark(H, 'toss'); C.emit('warn', H); C.emit('team', '덩치가 던진다!'); }
    else if (k === 'cross') { for (const [i, e] of X.slice(0, 2).entries()) { C.set(e, 'aimr'); e.t = -i * .22; C.emit('warn', e); } this.bark(X[0], 'cross'); C.emit('team', '쌍칼 두 명이 엇갈려 온다!'); }
    else if (k === 'bash') { for (const e of S.slice(0, 2)) { e.rushT = 1.3; e.cd = 9; } this.bark(S[0], 'bash'); C.emit('team', '방패가 같이 밀고 온다!'); }
    else { U.slice(0, 2).forEach((e, i) => { C.set(e, 'aim'); e.t = -i * .35; C.emit('aim', e); }); this.bark(U[0], 'volley'); C.emit('team', '둘이 같이 겨눈다!'); }
  }
  // 덩치가 동료를 던진다: 들어 올리고, 던지고, 떨어진다. 도중에 덩치를 치면 풀린다
  toss(dt) {
    const q = this.tm, C = this.C, P = this.P.p, { H, G } = q; q.t += dt; const free = (e, st) => { e.tm = 0; if (!e.dead && e.st !== 'duo') C.set(e, st); }; if (G.dead || G.st !== 'leap' || !q.f && (H.dead || H.st !== 'wind')) { H.tm = 0; G.tm = 0; if (!G.dead && G.st === 'leap') { G.p.y = Math.max(G.p.y, G.arena.y); C.set(G, 'juggle'); G.v.x = G.v.z = 0; G.v.y = 1; } if (!H.dead && H.st === 'wind') C.set(H, 'move'); this.tm = null; return; }
    if (!q.f) { H.yaw += wrap(Math.atan2(P.x - H.p.x, P.z - H.p.z) - H.yaw) * Math.min(1, dt * 8); H.t = Math.min(H.t, .5); const u = Math.min(1, q.t / .5), k = u * u * (3 - 2 * u); G.p.x = q.x + (H.p.x - q.x) * k; G.p.z = q.z + (H.p.z - q.z) * k; G.p.y = q.y + (H.p.y + 2.5 - q.y) * k; G.yaw = H.yaw; if (q.t > .95) { q.f = 1; q.t = 0; const A = G.arena; q.x = G.p.x; q.y = G.p.y; q.z = G.p.z; q.X = clamp(P.x + this.P.v.x * .25, A.x0 + .6, A.x1 - .6); q.Z = clamp(P.z + this.P.v.z * .25, A.z0 + .6, A.z1 - .6); q.T = clamp(hyp(q.X - q.x, q.Z - q.z) / 19, .4, .75); H.tm = 0; C.set(H, 'swing'); H.done = true; C.emit('whoosh', H); C.emit('warn', G); } return; }
    const u = Math.min(1, q.t / q.T); G.p.x = q.x + (q.X - q.x) * u; G.p.z = q.z + (q.Z - q.z) * u; G.p.y = q.y + (G.arena.y - q.y) * u + Math.sin(u * PI) * 1.7; G.yaw = Math.atan2(q.X - q.x, q.Z - q.z); if (u < 1) return; G.p.y = G.arena.y; G.tm = 0; this.tm = null; const d = hyp(P.x - G.p.x, P.z - G.p.z); C.set(G, 'move'); G.cd = 1; if (d < 2.2 && Math.abs(P.y - G.p.y) < 2) C.damage(15, G.p.x, G.p.z, 13, G); else { C.set(G, 'floor'); } C.emit('thud', G);
  }
  scare(e) { if (e.fear || e.obj || e.hos || !e.arena) return; e.fear = .01; e.hp = Math.min(e.hp, 1); this.fled++; this.barkT = 0; this.bark(e, 'fear'); }
  // 큰 기술로 쓰러지면 둘레가 움찔한다
  shock(e, r = 7) { if (this.awe > 0) return; let n = 0, o1; for (const o of this.C.E) if (o !== e && !o.dead && o.arena && !BIG(o) && !o.un && o.st === 'move' && hyp(o.p.x - e.p.x, o.p.z - e.p.z) < r) { o.cd = Math.max(o.cd, .9 + rnd() * .5); n++; o1 = o; } if (n > 1) { this.awe = 1.15; this.bark(o1, 'back', .4); } }
  // 움직일 방향과 속도. 없으면 null
  move(e, dt, d, dx, dz, dy) {
    const P = this.P.p, k = e.k, A = e.arena; if (e.fear) {
      e.fear += dt; const cx = (A.x0 + A.x1) / 2, cz = (A.z0 + A.z1) / 2; let ax = -dx, az = -dz; const l = hyp(ax, az) || 1; ax /= l; az /= l; e.cd = 2; const m = Math.min(e.p.x - A.x0, A.x1 - e.p.x, e.p.z - A.z0, A.z1 - e.p.z);
      if (m < 1.1 && e.fear > .5) { this.flee(e, cx, cz); return { x: 0, z: 0 }; } if (e.fear > 5) { e.fear = 0; e.chk = 1; } return { x: ax * k.sp * 1.55, z: az * k.sp * 1.55, face: Math.atan2(ax, az) };
    }
    if (e.obj) { const o = e.obj, X = o.x - e.p.x, Z = o.z - e.p.z, l = hyp(X, Z) || 1; if (d < 3.2 && e.flash > .2) e.obj = null; if (l > 1.9) return { x: X / l * k.sp, z: Z / l * k.sp, face: Math.atan2(X, Z) }; if (e.cd < 0) { e.cd = 1.5; e.st = 'swing'; e.t = 0; e.done = true; this.hitObj?.(e, o); } return { x: 0, z: 0, face: Math.atan2(X, Z) }; }
    if (e.hos) return { x: 0, z: 0, face: Math.atan2(dx, dz) };
    if (e.type === 'gun' && !e.noGun) { // 붙으면 물러나고, 가려지면 옆으로 옮긴다
      if ((e.seeT = (e.seeT || 0) - dt) < 0) { e.seeT = .4 + rnd() * .2; const l = hyp(d, dy) || 1; e.blind = !!ray(e.p.x, e.p.y + 1.4, e.p.z, dx / l, dy / l, dz / l, l - .8); } if (d < 6.5) return { x: -dx / d * k.sp * 1.15, z: -dz / d * k.sp * 1.15 }; if (e.blind) return { x: -dz / d * k.sp * e.side, z: dx / d * k.sp * e.side }; return null; }
    if (e.guard && !e.guard.dead) { const g = e.guard, X = P.x - g.p.x, Z = P.z - g.p.z, l = hyp(X, Z) || 1, tx = g.p.x + X / l * 2.3, tz = g.p.z + Z / l * 2.3, qx = tx - e.p.x, qz = tz - e.p.z, q = hyp(qx, qz); if (d > 3.2) { const s = Math.min(1, q); return { x: qx / (q || 1) * k.sp * s, z: qz / (q || 1) * k.sp * s }; } }
    if (e.slot === undefined || e === this.C.lead || BIG(e) && e.type !== 'heavy' || e.mod === 'bomb') { if (this.awe > 0 && !BIG(e) && d < 7) return { x: -dx / d * k.sp * .8, z: -dz / d * k.sp * .8 }; return null; }
    const R = (this.awe > 0 ? 6.6 : 4.1) + (e.id % 3) * .5, tx = P.x + Math.sin(e.slot) * R, tz = P.z + Math.cos(e.slot) * R, X = tx - e.p.x, Z = tz - e.p.z, l = hyp(X, Z), my = Math.atan2(-dx, -dz), df = wrap(e.slot - my); if (d > 15) return null;
    if (Math.abs(df) > .55 && d < R + 3) { const s = Math.sign(df), rad = clamp((d - R) * .5, -.6, .6), tnx = Math.cos(my) * s, tnz = -Math.sin(my) * s; return { x: (tnx + dx / d * rad) * k.sp * .95, z: (tnz + dz / d * rad) * k.sp * .95 }; }
    if (l < .5) return { x: Math.cos(e.t + e.seed) * .4, z: Math.sin(e.t * .8 + e.seed) * .4 }; const s = Math.min(1, l * .7); return { x: X / l * k.sp * s, z: Z / l * k.sp * s };
  }
  // 앞을 맡을 놈을 고를 때: 등 뒤에 있으면 먼저 나선다
  bias(e) { const a = Math.atan2(e.p.x - this.P.p.x, e.p.z - this.P.p.z), b = Math.abs(wrap(a - (this.look ? this.look.yaw : 0))); return (b > 1.9 ? -1.4 : 0) + (e.fear || e.obj || e.hos ? 99 : 0); }
  // 둘이 맞춰 들어온다
  pair() { if (this.pairT > 0 || this.C.dead) return false; const L = this.C.E.filter(e => !e.dead && e.arena && !BIG(e) && !e.fear && !e.obj && !e.hos && ['goon', 'fast'].includes(e.type) && e.st === 'move' && hyp(e.p.x - this.P.p.x, e.p.z - this.P.p.z) < 5.6); if (L.length < 3) return false; L.sort((a, b) => this.bias(a) - this.bias(b)); const a = L[0], b = L.find(o => o !== a && Math.abs(wrap(Math.atan2(o.p.x - this.P.p.x, o.p.z - this.P.p.z) - Math.atan2(a.p.x - this.P.p.x, a.p.z - this.P.p.z))) > 1.5); if (!b) return false; this.pairT = 9 + rnd() * 5; this.barkT = 0; this.bark(a, 'pair'); for (const e of [a, b]) { e.rushT = .9; e.cd = 9; } return [a, b]; }
  flee(e, cx, cz) { e.dead = true; e.gone = 1; e.t = 0; e.hp = 0; const x = e.p.x - cx, z = e.p.z - cz, l = hyp(x, z) || 1; e.v.x = x / l * 9; e.v.z = z / l * 9; e.v.y = 7; this.C.emit('fled', e); }
  /* ---------- 아직 못 알아챈 적: 순찰과 시야 ---------- */
  patrol(e, dt) {
    const P = this.P, p = P.p, u = e.un, k = e.k; const q = u.path[u.i], X = q[0] - e.p.x, Z = q[1] - e.p.z, l = hyp(X, Z); let sp = 0, want = e.yaw;
    if (u.sus > .25) { want = Math.atan2(u.lx - e.p.x, u.lz - e.p.z); if (!u.hm) { u.hm = 1; this.bark(e, 'hm'); } } else { u.hm = 0; if (u.wait > 0) { u.wait -= dt; want = u.y0 + Math.sin(u.wait * 1.7) * .9; } else if (l < .5) { u.i = (u.i + 1) % u.path.length; u.wait = 1.6 + rnd() * 2.2; u.y0 = e.yaw; } else { sp = 1.5; want = Math.atan2(X, Z); } }
    e.yaw += wrap(want - e.yaw) * Math.min(1, dt * 3.4); e.v.x = Math.sin(e.yaw) * sp; e.v.z = Math.cos(e.yaw) * sp; e.p.x += e.v.x * dt; e.p.z += e.v.z * dt; e.p.y = e.arena.y; e.ph += sp * dt; e.st = 'idle';
    // 보인다: 앞쪽 부채꼴, 너무 높으면 못 본다. 바로 뒤는 뛰어올 때만 듣는다
    const dx = p.x - e.p.x, dz = p.z - e.p.z, dy = p.y - e.p.y, d = hyp(dx, dz) || .01, a = Math.abs(wrap(Math.atan2(dx, dz) - e.yaw)), run = hyp(P.v.x, P.v.z); let see = 0; if (d < u.R && dy < 4.6 && dy > -3 && a < .60) { const L = hyp(d, dy) || 1; if (!ray(e.p.x, e.p.y + 1.55, e.p.z, dx / L, (dy - .3) / L, dz / L, L - .5)) see = (1.15 - d / u.R) * 3.3; } else if (d < 3.4 && Math.abs(dy) < 2 && run > 8.5) see = .9;
    if (see) { u.lx = p.x; u.lz = p.z; } u.sus = clamp(u.sus + dt * (see || -.35), 0, 1); if (u.sus >= 1) this.alarm(e);
  }
  // 쓰러진 동료를 본 적
  body(e) { for (const o of this.C.E) if (o !== e && !o.dead && o.un) { const dx = e.p.x - o.p.x, dz = e.p.z - o.p.z, d = hyp(dx, dz); if (d < 9 && Math.abs(wrap(Math.atan2(dx, dz) - o.yaw)) < .7 || d < 3) { o.un.lx = e.p.x; o.un.lz = e.p.z; o.un.sus = Math.max(o.un.sus, .72); } } }
  alarm(e) { let n = 0; const solo = e.un && e.un.solo; for (const o of this.C.E) if (o.un && (!solo || o === e)) { o.un = null; o.hp = o.max; o.st = 'move'; o.t = 0; o.cd = .8 + rnd(); n++; } if (n) { this.barkT = 0; this.bark(e, 'see'); this.C.emit('alarm', e); } }
}
