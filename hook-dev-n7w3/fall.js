// 흑화로 가는 길: 악명이 쌓일 때마다 구해 준 사람들이 등을 돌린다. 매번 참을지, 칼을 뽑을지 고른다
import * as THREE from 'three';
import { boxesIn, spotAt } from './city.js';
import { HOSP } from './mission.js';
import { addFront } from './insdat.js';
import { COP } from './crime.js';
import { SC2 } from './scenes2.js';
export const TH = [20, 45, 70, 90];
const NM = ['현상금', '안 열리는 문', '식기 전에 와라', '숫자'], MK = { x: 34, z: 131 };
export class Fall {
  constructor(o) { Object.assign(this, o); this.run = null; this.cd = 0; this.D.CF.cop1 = COP.goon; this.D.CF.cop2 = COP.shield; }
  get n() { return this.SV.fall || 0; }
  get cap() { return this.n < 4 ? TH[this.n] : 100; }
  // 병원 문: 밝은 유리문과 빨간 응급실 글자
  door() {
    const r = spotAt(...HOSP), b = boxesIn(r.x - .4, r.z - .4, r.x + .4, r.z + .4).filter(q => q.y0 < 1 && q.x1 - q.x0 > 10).sort((a, b) => b.y1 - a.y1)[0], z = b.z1; let x = (b.x0 + b.x1) / 2, bs = 1e9; for (let X = b.x0 + 4; X < b.x1 - 4; X += .8) { let bad = Math.abs(X - (b.x0 + b.x1) / 2) * .04; for (const [q, w] of [[0, 1.1], [0, 2.4], [0, 3.6], [-1, 3], [1, 3], [0, 5]]) if (!this.hap.folk.free(X + q, z + w, 0) || boxesIn(X + q - .4, z + w - .4, X + q + .4, z + w + .4).some(o => o.y1 > .2 && o.y0 < 2)) bad += 1; for (const o of this.hap.world.spots) if (Math.hypot(o.x - X, o.z - z - 2.5) < 3) bad += .7; if (bad < bs) { bs = bad; x = X; } } if (!this.dr) { const g = this.dr = new THREE.Group(), M = (w, h, d, c, X, Y, Z, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), e ? new THREE.MeshBasicMaterial({ color: new THREE.Color(...e) }) : new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .4 })); m.position.set(X, Y, Z); g.add(m); }; M(5.4, 3.5, .16, '#6f7883', 0, 1.75, .02); for (const s of [-1, 1]) M(1.9, 2.5, .05, 0, s * .98, 1.28, .12, [.40, .47, .50]); M(.07, 2.6, .10, '#59616c', 0, 1.3, .14); for (const s of [-1, 1]) { M(.07, 2.6, .10, '#59616c', s * 1.96, 1.3, .14); M(.04, .7, .08, '#aeb6c0', s * .16, 1.2, .20); } M(4.0, .08, .10, '#59616c', 0, 2.6, .14); M(5.8, .12, 1.7, '#8b949e', 0, 3.55, .9); const c = document.createElement('canvas'); c.width = 384; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#c4161c'; q.fillRect(0, 0, 384, 96); q.fillStyle = '#fff'; q.font = '900 62px "Noto Sans KR",sans-serif'; q.textAlign = 'center'; q.fillText('응 급 실', 192, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .65), new THREE.MeshBasicMaterial({ map: t, color: '#c8c8c8' })); s.position.set(0, 3.03, .16); g.add(s); g.position.set(x, 0, z + .02); this.scene.add(g); } this.dr.visible = true; return { x, z };
  }
  start(k) {
    const p = this.P.p, D = this.D; let steps; this.C.clear();
    if (k === 0) { const A = this.place(); if (!A) return false; steps = [{ fight: A, waves: [['goon', 'goon']], label: '맞고 있는 알바생 구하기' }, { scene: 'bad1' }]; }
    else if (k === 1) { const d = this.door(); addFront(d.x, d.z + 3, 4.2, 4.5); this.C.hp = Math.min(this.C.hp, this.C.max * .4); SC2.bad2.cast[0].abs = [d.x + .3, 0, d.z + 1.1]; steps = [{ go: [{ x: d.x, y: 0, z: d.z + 3.6, w: 5 }], label: '상처를 치료하러 하늘병원으로' }, { scene: 'bad2' }]; }
    else if (k === 2) { this.card('문자 · 순자 사장님', '식기 전에 와라.', 7); steps = [{ go: [{ x: MK.x, y: 0, z: MK.z, w: 6 }], label: '야시장으로 가기' }, { scene: 'bad3' }]; }
    else { const m = D.main, w = m > 11 && m < 22 ? '제비' : m < 2 ? '순자 사장님' : '유진'; for (const s of SC2.bad4.L) if (s.yj) s.say[0] = w; steps = [{ scene: 'bad4' }]; }
    this.run = { k, last: 0, n: steps.length - 1 }; D.start({ name: NM[k], sub: '', night: 1, xp: 0, steps }, 6); if (k === 0) { const A = D.cur.arena; this.hap.free(); const v = this.hap.lend(p.x + Math.sin(this.hero.yaw) * 5, 0, p.z + Math.cos(this.hero.yaw) * 5, { pose: 3, base: 3 }); this.hap.hold = 1e9; this.hap.say(v, '살려 주세요!'); this.vic = v; } this.snd.play('warn'); return true;
  }
  free() { if (this.vic) { this.vic = null; this.hap.hold = 0; this.hap.free(1); } }
  ask(k) {
    this.life.open(`<h2>${['신고당했다', '문이 닫혔다', '함정이었다', '목소리가 웃는다'][k]}</h2><p>참으면 악명이 내려가고, 칼을 뽑으면 돌아가기 더 어려워져.</p><div style="display:flex;gap:12px;margin-top:22px"><button class="m" data-h style="flex:1;min-height:58px;font-size:19px">참는다</button><button data-d style="flex:1;min-height:58px;font-size:19px;background:#5a1f9e">칼을 뽑는다</button></div>`);
    const e = this.life.el, end = f => { this.life.close(); this.SV.fall = k + 1; f(); this.dk.SV.inf = this.dk.v; this.save(); this.cd = 6; }; e.querySelector('[data-h]').onclick = () => end(() => { this.dk.v = TH[k] - 15; this.P.inv = 2; this.pop('칼에서 손을 뗐어. 악명이 내려갔어'); this.snd.play('clank', .4); this.C.hp = this.C.max; }); e.querySelector('[data-d]').onclick = () => end(() => { this.dk.v = Math.min(TH[k] + 8, k < 3 ? TH[k + 1] - 1 : 99); this.draw(k); });
  }
  // 칼을 뽑으면 그 자리에서 싸움이 난다
  draw(k) {
    const p = this.P.p, C = this.C, A = this.place() || { x: p.x, y: p.y, z: p.z, x0: p.x - 9, x1: p.x + 9, z0: p.z - 9, z1: p.z + 9 }, L = [['goon', 'goon'], ['goon', 'shield', 'goon'], ['goon', 'shield', 'fast', 'goon'], ['gun', 'shield', 'fast', 'heavy']][k], cl = (v, a, b) => Math.max(a, Math.min(b, v)); C.hp = Math.max(C.hp, C.max * .7); C.focus = 100; L.forEach((t, i) => { const a = this.hero.yaw + (i - (L.length - 1) / 2) * .8, e = C.spawn(t, cl(p.x + Math.sin(a) * 6.5, A.x0 + 1, A.x1 - 1), A.y, cl(p.z + Math.cos(a) * 6.5, A.z0 + 1, A.z1 - 1), A); e.skin = COP[t]; e.cop = 1; e.cd = 1.4 + i * .5; }); const H = this.heat; H.pts = [16, 46, 60, 90][k]; H.lv = [1, 2, 2, 3][k]; H.last = { x: p.x, z: p.z }; H.cool = 0; H.told = 1; H.nc = 8; this.hero.wantS = 1; this.snd.play('cut', 1); this.quake(.4); this.pop('칼을 뽑았어. 악명이 올라');
  }
  update(dt, play) {
    if (this.D.cur && this.D.cur.sc && this.D.cur.sc.id === 'bad2' && this.D.cur.sc.t < .1) this.hero.yaw = Math.PI;
    this.cd -= dt; const D = this.D, r = this.run, dk = this.dk; if (r) { if (D.cur) { if (D.cur.i >= r.n) { r.last = 1; } return; } this.run = null; if (r.last && !dk.on) { this.free(); this.ask(r.k); } else { this.free(); this.cd = 25; } return; }
    if (this.dr && this.dr.visible && Math.hypot(this.dr.position.x - this.P.p.x, this.dr.position.z - this.P.p.z) > 140) this.dr.visible = false;
    const k = this.n; if (!play || dk.on || dk.pre || dk.seq >= 0 || D.cur || k > 3 || dk.v < TH[k] || this.C.dead) { this.wt = 0; return; }
    this.wt = (this.wt || 0) + dt; const cops = this.C.near && !this.C.E.some(e => !e.dead && !e.cop && !e.un && e.type !== 'drone' && Math.hypot(e.p.x - this.P.p.x, e.p.z - this.P.p.z) < 24); // 경찰이 붙어 있어도 이야기는 이어진다
    if (this.wt > 7 && !(this.hn > 0)) { this.hn = 22; if (this.P.p.y > 5 && k !== 3) this.pop('뭔가 이상해. 땅으로 내려가 보자'); else if (this.C.near && !cops) this.pop('주변의 적부터 정리하자'); } this.hn = (this.hn || 0) - dt;
    if (this.cd > 0 || this.C.near && !cops || this.P.st !== 'ground' || this.P.p.y > 5 && k !== 3) return; if (this.hap.e || this.heat.lv) { this.heat.lv && this.heat.clear(); if (this.hap.e) this.hap.fail(''); } if (!this.start(k)) this.cd = 1.5; else this.wt = 0;
  }
}
