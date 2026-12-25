// 줄을 걸고 버티기: 달리는 차 세우기, 떨어지는 간판 받치기, 멈춘 곤돌라 끌어올리기
import * as THREE from 'three';
import { ray, boxesIn } from './city.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
export class Tug {
  constructor(o) {
    Object.assign(this, o); this.on = null; this.c = null; this.cd = 0; this.T = 0; const mk = h => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;opacity:0;pointer-events:none;z-index:3'; e.innerHTML = h; document.getElementById('hud').append(e); return e; };
    this.el = mk('<div style="position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:7px;white-space:nowrap;font-weight:800;font-size:16px;background:rgba(7,11,19,.82);border-radius:8px;padding:6px 12px;border:1px solid #c9ff2e"><kbd style="position:static;transform:none;margin:0">C</kbd><span></span></div>'); if (this.touch) this.el.querySelector('kbd').remove(); this.lb = this.el.querySelector('span');
    this.bar = mk(`<div style="position:absolute;transform:translate(-50%,-50%);width:230px;text-align:center;font-weight:800;font-size:17px;text-shadow:0 1px 6px #000">${this.touch ? '스틱을 아래로 당겨 버티기' : '<kbd style="position:static;transform:none;margin:0">S</kbd> 꾹 눌러 버티기'}<div style="height:9px;margin-top:9px;border-radius:5px;background:rgba(0,0,0,.55);overflow:hidden"><i style="display:block;height:100%;width:0;background:#c9ff2e"></i></div></div>`); this.fill = this.bar.querySelector('i');
  }
  // 지금 걸 수 있는 것
  scan() { const p = this.P.p; if (['ride', 'spin', 'strike', 'hurt', 'duo'].includes(this.P.st) || this.drv.on || this.C.near && !this.any) return null; for (const s of this.src) { const h = s.hk && s.hk(); if (!h) continue; const dx = h.x - p.x, dy = h.y - p.y - 1.2, dz = h.z - p.z, d = hyp(dx, dy, dz); if (d > h.R || d < 1.6) continue; const r = h.see === 0 ? null : ray(p.x, p.y + 1.2, p.z, dx / d, dy / d, dz / d, d - 1.4); if (r) continue; return { s, h }; } return null; }
  pull() { if (this.on || !this.c || this.cd > 0) return false; const { s, h } = this.c, p = this.P.p; this.on = { s, h, k: 0, t: 0, y: p.y, L: clamp(hyp(h.x - p.x, h.z - p.z), 5, 13), x: p.x, z: p.z }; this.hero.fire(h); this.snd.play('hook'); this.snd.play('launch'); this.quake(.25); s.hkOn && s.hkOn(); return true; }
  drop(t) { const o = this.on; if (!o) return; this.on = null; this.cd = .9; this.hero.tug = 0; this.hero.let_go(); o.s.hkOff && o.s.hkOff(); if (t) { this.pop(t); this.snd.play('miss'); } }
  update(dt, t, back, jump, play) {
    this.cd -= dt; const P = this.P, p = P.p, o = this.on; if (!o) { if ((this.T -= dt) < 0) { this.T = .1; this.c = play && this.cd <= 0 ? this.scan() : null; } const c = this.c; if (c) { if (this.lb.textContent !== c.h.t) this.lb.textContent = c.h.t; this.mark(this.el, c.h.x, c.h.y + .4, c.h.z); } else this.el.style.opacity = 0; this.bar.style.opacity = 0; return; }
    this.el.style.opacity = 0; const h = o.s.hk(1); if (!h) return this.drop(); if (!play || jump || P.st === 'hurt' || P.st === 'strike' || this.C.dead) return this.drop(jump ? '줄을 놓았어' : ''); o.t += dt; const H = this.hero, dx = p.x - h.x, dz = p.z - h.z, d = hyp(dx, dz) || 1;
    if (h.mv) { // 차 뒤에 매달려 미끄러진다
      const X = h.x + dx / d * o.L, Z = h.z + dz / d * o.L, L = boxesIn(X - .35, Z - .35, X + .35, Z + .35).some(b => b.y1 > .9 && b.y0 < 1.6); if (L) { if ((o.bad = (o.bad || 0) + dt) > .22) return this.drop('줄이 모퉁이에 걸려 끊어졌어'); } else o.bad = 0; const v0x = p.x, v0z = p.z; if (d > o.L && !L) { p.x = X; p.z = Z; } o.y = Math.max(.02, o.y - dt * (6 + o.t * 20)); p.y = o.y; const n = Math.max(dt, .004); P.v.x = clamp((p.x - v0x) / n, -45, 45) * .2; P.v.z = clamp((p.z - v0z) / n, -45, 45) * .2; const sp = hyp(p.x - v0x, p.z - v0z) / n; if (p.y < .1 && sp > 4) { for (const s of [-1, 1]) if (rnd() < dt * 50) this.fx.put(p.x + s * .15, .06, p.z, .05, .02, back ? [3, 1.8, .5] : [.5, .5, .55], .3, (p.x - v0x) / n * .3 + rnd() - .5, 1 + rnd() * 2, (p.z - v0z) / n * .3 + rnd() - .5, 1, .9); if ((o.sl = (o.sl || 0) - dt) < 0) { o.sl = .3; this.snd.play('slide', back ? .5 : .25); } } }
    else { p.x = o.x; p.z = o.z; if (p.y > o.y + .02 || P.st !== 'ground') { const r = ray(p.x, p.y + .3, p.z, 0, -1, 0, 4); if (!r) return this.drop('발 디딜 데가 필요해'); p.y = o.y = r.y; } P.v.x = P.v.z = 0; }
    P.inv = Math.max(P.inv || 0, .3); P.v.y = 0; P.st = 'ground'; P.gnd = true; P.A = null; H.tug = 1; H.tugB = back ? 1 : 0; H.tugY = Math.atan2(h.x - p.x, h.z - p.z); if (H.anchor) H.anchor.set(h.x, h.y, h.z); H.free = false; H.ra = 1; o.k = clamp(o.k + dt * (back ? 1 : -.25) / h.D, 0, 1); if (back && (o.q = (o.q || 0) - dt) < 0) { o.q = .16; this.quake(.10 + o.k * .10); } this.fill.style.width = o.k * 100 + '%'; this.bar.style.opacity = 1; this.bar.style.transform = `translate(${innerWidth / 2}px,${innerHeight * .70}px)`;
    o.s.hkPull && o.s.hkPull(dt, o.k, back); if (o.k >= 1) { const s = o.s; this.drop(); s.hkDone(); }
  }
}
// 날아다닐 때 들리는 무전. 이야기에 맞춰 말하는 사람이 바뀐다
const YU = ['지금 속도면 신호등 무시한 거 스물두 번째야. 하늘엔 신호등 없지만.', '방금 창문에 있던 애가 손 흔들었어. 봤어?', '관제 화면에선 넌 점 하나야. 근데 제일 빨라.', '오늘 커피 네 잔째. 심장이 너보다 빨라.', '너 방금 간판 스쳤지? 머플러 끝에 불붙는 줄 알았어.', '비 오면 미끄럽지 않아? 아, 넌 안 걷는구나.', '옆 건물 옥상에 텃밭 있다. 상추 밟지 마.', '비둘기들이 너 피하는 법을 배웠어. 진화야, 진화.', '이 시간에 깨어 있는 사람, 너랑 나랑 편의점 알바뿐이야.', '택시 기사님들이 너 때문에 하늘 보다가 급정거한대.', '방금 그 회전, 녹화했어. 심심할 때 볼 거야.', '다음엔 나도 태워 줘. 아니야, 취소. 멀미 나.', '너 착지할 때마다 건물 센서가 지진이래.', '오늘 도시 조용하네. 이런 말 하면 꼭 뭐가 터지더라.', '배고프면 아래 봐. 야시장 불빛 보이지?', '머플러 안 추워? 그거 하나로 겨울 나는 거야?'];
const YU2 = ['한결아, 오늘은 진짜 별일 없다. 그냥 날아.', '이름 부르니까 아직도 어색해? 한결아. 한결아. 한결아.', '별 보여? 화면엔 안 잡히는데 넌 보이잖아.', '반디가 너 따라가고 싶대. 배터리 7퍼센트인데.', '첨탑 불 꺼지고 나서 별이 세 배로 늘었어.', '오늘 붕어빵 네가 사. 어제 내가 샀어.'];
const JB = ['야, 여기선 내가 무전 담당이다. 유진 언니만큼은 못 해도.', '오른쪽 건물 옥상, 내 지름길이야. 쓰면 통행료 내.', '너 줄 타는 거 뒤에서 보면 좀 멋있다. 좀.', '곰치 형이 문짝에 이름 붙였어. 철수래.', '유진 언니 꼭 찾자. 그 언니 농담 그립다, 진짜로.', '방금 속도 내 기록보다 느렸어. 0.3초. 분하지?', '두억시니 아저씨가 너 잘 먹고 다니냐고 물어보래.', '나도 갈고리 하나 만들까? 역시 뛰는 게 편해.'];
export class Chat {
  constructor(o) { Object.assign(this, o); this.nx = 14; this.air = 0; this.L = []; }
  get who() { const m = this.D.main; return this.dk.on || m < 2 ? null : m > 11 && m < 22 ? '제비' : '유진'; }
  update(dt, ok) {
    const P = this.P; if (!ok || this.C.near) { this.air = 0; return; } this.nx -= dt; if (['swing', 'zip', 'air'].includes(P.st) && P.p.y > 8) this.air += dt; else this.air = Math.max(0, this.air - dt * .6); if (this.nx > 0 || this.air < 5) return; const w = this.who; if (!w) return; const L = (w === '제비' ? JB : this.D.main >= this.D.count ? [...YU2, ...YU] : YU).filter(q => !this.L.includes(q)); if (!L.length) { this.L.length = 0; return; } const s = L[rnd() * Math.min(L.length, 6) | 0]; this.L.push(s); if (this.L.length > 12) this.L.shift(); this.nx = 42 + rnd() * 30; this.air = 0; this.say(w, s);
  }
}
