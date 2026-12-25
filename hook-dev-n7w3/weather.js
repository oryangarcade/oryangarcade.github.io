// 밤마다 다른 날씨: 비, 안개, 눈, 폭풍, 맑은 새벽
const W = { 1: [0, 0, 0, 1], 2: [.85, 0, 0, .35], 3: [.35, 1, 0, 1], 4: [.4, 0, 1, 1], 5: [0, .45, 0, 0] };
export class Weather {
  constructor(PW, SK, boom) { this.u = PW.uWx.value; this.boom = boom; this.v = null; this.storm = 0; this.snow = 0; this.fall = 1; this.fl = 0; this.nx = 6; this.dawnT = 0; this.keep = 0; this.pick = 0; }
  skip() { this.pick = 1 + Math.floor(Math.random() * 5); }
  update(dt, T, D, evil, inside) {
    const c = D.cur, done = D.main >= D.count, n = this.pick || (evil ? 4 : c && c.m.night || (done ? 1 + Math.floor(T / 420) % 5 : D.night)), w = c && c.m.mem ? W[4] : W[n] || W[1]; if (!this.v) this.v = [...w]; const k = 1 - Math.exp(-dt * .5); for (let i = 0; i < 4; i++) this.v[i] += (w[i] - this.v[i]) * k;
    this.snow = this.v[1] > .5 ? 1 : 0; this.storm = this.v[2]; this.fall = this.v[3]; this.fl *= Math.exp(-dt * 5); if (this.storm > .5 && (this.nx -= dt) < 0) { this.nx = 7 + Math.random() * 14; this.fl = .5 + Math.random() * .5; this.f2 = .12; this.boom(inside ? .3 : this.fl); } if (this.f2 > 0 && (this.f2 -= dt) <= 0) this.fl = Math.max(this.fl, .55);
    const u = this.u; u.x = this.v[0]; u.y = this.v[1]; u.z = this.fl; u.w += ((this.dawnT || this.pick === 6 ? 1 : 0) - u.w) * Math.min(1, dt * (this.dawnT ? .8 : 2)); if (u.w < .003) u.w = 0;
  }
}
