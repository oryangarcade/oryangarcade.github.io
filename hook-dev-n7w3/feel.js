// 때리는 맛: 기술마다 소리, 적이 꺾이는 쪽, 날아가는 모양, 화면이 밀리는 쪽이 다르다. 시간은 멈추지 않는다
import * as THREE from 'three';
const hyp = Math.hypot, rnd = Math.random;
// s 칼이 지나가는 쪽(+1 왼쪽에서 오른쪽), l 몸이 꺾이는 앞뒤, z 옆으로 기우는 정도, k 무릎이 꺾이는 정도, w 무게, u 화면 위아래, r 쓰러질 때 [미는 힘, 띄우는 힘, 도는 힘]
const F = {
  jab: { s: 1, l: -.7, z: .5, k: .3, w: .25, u: -.2, r: [1, 1, 1] }, cross: { s: -1, l: -.5, z: -.8, k: .2, w: .32, u: 0, r: [1.05, .9, -1.6] }, hook: { s: 1, l: -.3, z: 1, k: .3, w: .4, u: .2, r: [1.05, 1.1, 2] }, elbow: { s: -1, l: .5, z: -.7, k: .6, w: .48, u: -.4, r: [1, .8, -1.4] },
  knee: { s: .3, l: 1.2, z: .1, k: 1.2, w: .6, u: -.8, r: [.7, .45, .2] }, spinkick: { s: -1, l: -.8, z: -1.5, k: .4, w: .85, u: .1, r: [1.25, 1.15, -3.4] }, sweep: { s: -1, l: .7, z: -1.3, k: 1.5, w: .6, u: .5, r: [.7, 1.5, -2.4] }, axe: { s: 0, l: 1.7, z: 0, k: 1.8, w: 1, u: -1.3, r: [.45, -.6, 0] },
  upper: { s: 0, l: -1.7, z: 0, k: -.2, w: .8, u: 1.3, r: [.7, 1.7, .3] }, dropkick: { s: 0, l: -1.9, z: 0, k: .2, w: 1, u: .1, r: [1.5, 1, .4], b: 1 }, counter: { s: -1, l: -1, z: -1.2, k: .6, w: 1, u: .2, r: [1.2, 1.1, -2.4] }, air1: { s: -1, l: -.5, z: -.6, k: 0, w: .3, u: .1, r: [1, 1, -1] }, air2: { s: 1, l: -.5, z: .8, k: 0, w: .42, u: .2, r: [1, 1.1, 2] },
  spike: { s: 0, l: 1.8, z: 0, k: 1, w: 1, u: -1.5, r: [.5, -1.6, 0] }, kick: { s: 0, l: -1.5, z: .2, k: .2, w: .8, u: .1, r: [1.3, 1, .4], b: 1 }, throw: { s: 1, l: -.6, z: .8, k: .6, w: .8, u: 0, r: [1, 1, 1.5], b: 1 }, spin: { s: -1, l: -.4, z: -1, k: .3, w: .45, u: 0, r: [1.1, 1, -2] }
};
const D0 = { s: 0, l: -.8, z: 0, k: .4, w: .5, u: 0, r: [1, 1, .6], b: 1 };
export class Feel {
  constructor(o) { Object.assign(this, o); this.rx = 0; this.rv = 0; this.ht = 0; this.T = 0; this.gr = 0; this.L = []; }
  // 싸움에서 맞는 일이 생긴 그 순간. 몸을 꺾고, 소리를 겹치고, 화면을 살짝 민다
  hit(e, big, dead, own) {
    const P = this.P, m = own && P.mv ? F[P.mv.k] || D0 : D0, w = Math.min(1, m.w + (big ? .15 : 0)), dx = e.p.x - P.p.x, dz = e.p.z - P.p.z, l = hyp(dx, dz) || 1, X = dx / l, Z = dz / l, y = e.p.y + (e.type === 'drone' ? 0 : 1.25);
    // 적이 나를 보고 있는지, 등지고 있는지에 따라 꺾이는 쪽이 뒤집힌다
    const fr = -(Math.sin(e.yaw) * X + Math.cos(e.yaw) * Z), g = fr > -.2 ? 1 : -1, tough = e.max > 20 ? .45 : 1; e.fl = [m.l * g * (6 + w * 9) * tough, m.s * g * (7 + w * 8) * tough, m.z * g * (6 + w * 8) * tough, m.k * (6 + w * 8) * tough]; if (e.type === 'heavy') { e.fl = e.fl.map(v => v * .55); if (big && e.arena) this.fx.dust(e.p.x, e.p.y, e.p.z, 5, 1.2); } else if (e.type === 'fast') e.fl = e.fl.map(v => v * 1.35); if (dead && e.type === 'heavy') this.L.push({ e, t: .62 }); e.side = m.s * .6 || (rnd() - .5) * .6;
    if (dead && e.kx !== undefined) { e.kx *= m.r[0]; e.kz *= m.r[0]; e.ky = m.r[1] < 0 ? -9 * -m.r[1] : (e.ky || 3) * m.r[1]; e.side = m.r[2]; }
    if (e.type === 'heavy' && this.snd.c) { this.snd.tone('sine', 96, 34, .24, .55); this.snd.noise('lowpass', 420, 90, .18, .4); } const hard = e.shield || e.type === 'iron' || e.type === 'drone'; this.sound(m, w, hard, dead, own); if (!own) return;
    const rx = Z, rz = -X; this.push.x += (rx * m.s * (.6 + w * 1.5) + X * w * .8) ; this.push.z += (rz * m.s * (.6 + w * 1.5) + Z * w * .8); this.push.y += m.u * w * 1.3; this.rv += -m.s * (.10 + w * .26);
    // 칼이 지나간 쪽으로 튀는 불꽃. 방패나 쇠를 때리면 하얗게 많이 튄다
    const n = 5 + w * 10 + (hard ? 10 : 0) | 0, c = hard ? [3.2, 2.7, 1.8] : this.dark() ? [1.6, .8, 2.4] : [2.6, 1.5, .5]; for (let i = 0; i < n; i++) { const q = 5 + rnd() * 11 * (.6 + w), a = m.s * q, b = 1 + rnd() * 4; this.fx.put(e.p.x - X * .25, y + (rnd() - .5) * .35, e.p.z - Z * .25, .022 + rnd() * .025, .005, c, .16 + rnd() * .26, rx * a + X * b + (rnd() - .5) * 3, m.u * q * .7 + (rnd() - .3) * 4, rz * a + Z * b + (rnd() - .5) * 3, 1, .86); }
    if (m.l > 1 && e.arena && e.p.y - e.arena.y < .5) this.fx.dust(e.p.x, e.p.y, e.p.z, 6 + w * 6 | 0, 1 + w * .5);
  }
  sound(m, w, hard, dead, own) {
    const s = this.snd; if (!s.c) return; const t = s.c.currentTime; if (t - this.ht < .018) return; this.ht = t; if (s.bank && s.bank.has('cutB')) { // 새 효과음: 칼이면 베는 소리, 맨몸이면 묵직한 소리, 방패나 쇠면 쇳소리
      const B = s.bank, at = s.at, p = at ? s.pan(at.x, at.z) : 0, r = 1 + Math.min(10, this.C.combo) * .008, dk = this.dark() ? .88 : 1, bl = !m.b && own, h = w > .55 || dead, o = (g, q = 1) => ({ g, r: r * dk * q, p }); if (own && h) s.duck(.55); if (hard) { B.play(w > .7 ? 'metalB' : 'metal', o(1)); B.play('hit', o(.7)); } else if (bl) { B.play(h ? 'cutB' : 'cut', o(own ? 1 : .6)); if (w > .7) B.play('hitB', o(.6, .9)); } else B.play(h ? 'hitB' : 'hit', o(own ? 1 : .6)); if (dead) B.play('down', { g: .8, at: .30 + rnd() * .1, p }); if (!hard && t > this.gr && rnd() < .30 + w * .35) { this.gr = t + .25; this.grunt(dead ? .34 : .13 + w * .08, dead); } return; } const k = 1 + Math.min(12, this.C.combo) * .012 + (rnd() - .5) * .10, dk = this.dark() ? .82 : 1, bl = !m.b && own;
    if (bl) { s.noise('highpass', 6800 * k, 2400, .06 + w * .06, .26 + w * .14); s.noise('bandpass', (3400 - w * 1500) * k * dk, 700, .07 + w * .09, .34, 1.4); if (w > .55) s.tone('triangle', 2500 * k * dk, 1500 * dk, .16, .05); }
    s.tone('sine', (215 - w * 95) * k * dk, 62 - w * 28, .09 + w * .15, .50 + w * .45); s.noise('lowpass', 2100 - w * 900, 190, .07 + w * .07, .40 + w * .38); if (!bl) s.noise('bandpass', 850, 320, .08, .5, 1.1);
    if (w > .7) { s.tone('sine', 74 * dk, 30, .26, .55, .012); s.noise('lowpass', 500, 70, .22, .35, .7, .01); }
    if (hard) { const f = 700 + rnd() * 240; s.tone('triangle', f, f * .96, .20, .13); s.tone('sine', f * 2.42, f * 2.38, .30, .07); s.tone('sine', f * 3.9, f * 3.85, .16, .04); s.noise('highpass', 4200, 2600, .04, .30); }
    if (dead) { s.noise('lowpass', 820, 110, .22, .34, .8, .30 + rnd() * .1); s.tone('sine', 88, 36, .16, .40, .32); }
    if (!hard && t > this.gr && rnd() < .30 + w * .35) { this.gr = t + .25; this.grunt(dead ? .34 : .13 + w * .08, dead); }
  }
  // 짧은 신음. 사람마다 높이가 다르다
  grunt(d, dead) { const s = this.snd, c = s.c, t = c.currentTime + .02, f = 105 + rnd() * 75, o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * (dead ? .62 : .9), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.16, t + .015); a.gain.exponentialRampToValueAtTime(.001, t + d); const V = rnd() < .5 ? [620, 1080] : [480, 900]; for (const v of V) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = v; b.Q.value = 5; o.connect(b); b.connect(a); } a.connect(s.out); o.start(t); o.stop(t + d + .05); }
  // 크게 밀린 적은 발이 바닥을 긁는다
  update(dt) {
    this.T -= dt; if (this.T < 0) { this.T = .05; for (const e of this.C.E) if (!e.dead && e.st === 'hit' && e.arena && hyp(e.v.x, e.v.z) > 4.5) this.fx.dust(e.p.x, e.p.y, e.p.z, 2, .5); }
    for (const q of this.L) if ((q.t -= dt) <= 0) { const p = q.e.fig?.rag ? q.e.fig.root.position : q.e.p, y = q.e.arena.y; this.snd.play('slam'); this.quake?.(.45); this.fx.dust(p.x, y, p.z, 18, 2.6); this.wreck?.ground(p.x, y + .1, p.z, 3.4); } this.L = this.L.filter(q => q.t > 0);
    const h = Math.min(dt, .03); this.rv += (-this.rx * 230 - this.rv * 21) * h; this.rx += this.rv * h; return this.rx;
  }
}
