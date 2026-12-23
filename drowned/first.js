// ===== 첫 5분: 처음 잠수하는 사람을 한 단계씩 데려간다 =====
// 첫 잠수 하나에서 떼 사냥, 레어, 줄다리기, 모듈, 귀환을 전부 겪게 한다
const FIRST = {
  on: false, n: 0, t: 0, st: null,
  start(co) { this.on = !co && save.dives === 1; this.n = 0; this.t = 0; this.st = null; if (save.dives > 1) save.tut = 3; if (!this.on) { if (!co) { G.evK = { 2: 'herd', 3: 'box' }[save.dives]; if (G.evK) G.evT = 16; } return; } G.evT = 1e9; G.mid[0] = 2; G.logs = []; G.fish = G.fish.filter(f => f.y > 52 * T || !f.s.dmg); },
  // 화면 밖이지만 가까운 물속 빈자리
  spot(r0, r1, dy = 0) { const p = G.p; for (let k = 0; k < 400; k++) { const a = rand(-.4, Math.PI + .4), d = rand(r0, r1), x = p.x + Math.cos(a) * d, y = clamp(p.y + Math.sin(a) * d * .7 + dy, 300, 44 * T); if (G.w.f(x, y) < -52 && this.clear(p, x, y)) return { x, y }; } return G.w.open(9, 24, 45) || { x: p.x + 150, y: Math.max(p.y, 300) }; },
  clear(p, x, y) { for (let i = 1; i < 10; i++) if (G.w.f(lerp(p.x, x, i / 10), lerp(p.y, y, i / 10)) > -16) return false; return true; },
  put(id, n, r0, r1) { const q = this.spot(r0, r1), L = []; for (let i = 0; i < n; i++) { const f = addFish(SP[id], q.x + (n > 1 ? rand(-55, 55) : 0), q.y + (n > 1 ? rand(-40, 40) : 0)); f.gold = false; f.guide = 1; L.push(f); } return L; },
  alive() { return this.L?.filter(f => f.hp > 0 && !f.gone && dist(f, G.p) < 1500) || []; }, reeling() { return G.loot.some(l => l.s); },
  go(n) { this.n = n; this.t = 0; this.L = null; if (n > 1) { snd.play('rare', 0); G.rings.push({ x: G.p.x, y: G.p.y, r: 70, t: 0, d: .5, c: '#4df0dc' }); } },
  step(dt) {
    if (!this.on) return; this.t += dt; const p = G.p, c = g => Object.entries(G.quest).reduce((a, [i, n]) => a + (SP[i].g === g ? n : 0), 0); G.o2 = Math.min(o2max(), G.o2 + dt * .3); // 첫 잠수는 산소가 조금 천천히 닳는다
    if (this.n < 5 && G.o2 < o2max() * .34 && !this.reeling()) return this.go(5);
    if (this.n === 0) { if (p.y > 400) this.go(1); }
    else if (this.n === 1) { if (!this.L || !this.alive().length) this.L = [...this.put('z0_0', 5, 330, 480), ...this.put('z0_1', 1, 300, 460)]; if (G.caught >= 3) this.go(2); }
    else if (this.n === 2) { if (!this.alive().length && !this.reeling()) this.L = this.put('z0_6', 1, 420, 600); if (c(1) + c(2) > 0) this.go(3); }
    else if (this.n === 3) { if (!this.alive().length && !this.reeling()) this.L = this.put('z0_11', 1, 460, 640); if (c(2) > 0) this.go(4); }
    else if (this.n === 4) { if (!this.box) { this.box = { ...this.spot(400, 600), t: 0, open: 0 }; G.w.chests.push(this.box); } if (Object.keys(G.mods).length) { this.box = null; this.go(5); } }
  },
  hint(t) { // [안내, 진행]
    const tug = G.loot.some(l => l.need); if (this.n === 0) return t ? '왼쪽 화면을 끌어서 아래로 헤엄치자' : 'W A S D로 아래로 헤엄치자'; if (this.n === 1) return `${t ? '오른쪽 화면을 누르고 있으면 가까운 물고기를 쏜다' : '마우스로 겨누고 클릭해서 쏘자'}  ${Math.min(3, G.caught)}/3`; if (this.n === 2) return '파란 이름은 레어다. 훨씬 비싸게 팔린다'; if (this.n === 3) return tug ? `버틴다! ${t ? '오른쪽 화면을' : '마우스를'} 연타해서 끌어당기자` : '보라색은 에픽이다. 맞혀서 줄을 걸자'; if (this.n === 4) return '금색 캡슐을 열면 이번 잠수 동안 쓸 능력을 고른다';
    return G.p.y > 260 ? '산소가 떨어지기 전에 위로. 배에 타면 잡은 걸 전부 판다' : '배까지 올라가자'; },
  over(mark, on) { if (!this.on) return; const c = ['', '#a9bcc6', GRADES[1].c, GRADES[2].c][this.n] || '#ffd23f', p = G.p; if (this.n >= 1 && this.n <= 3) { const f = this.alive().sort((a, b) => dist(a, p) - dist(b, p))[0]; if (f) { mark(f, this.n === 1 ? '#4df0dc' : c, ['', '물고기', '레어', '에픽'][this.n]); if (on(f, 0) && !this.reeling()) { const y = f.y - f.r - 30 + Math.sin(time * 6) * 5; g.save(); g.translate(f.x, y); g.fillStyle = this.n === 1 ? '#4df0dc' : c; g.strokeStyle = 'rgba(2,8,16,.85)'; g.lineWidth = 3; poly(g, [-9, -9, 9, -9, 0, 5]); g.stroke(); g.fill(); g.restore(); } } } if (this.n === 4 && this.box) mark(this.box, '#ffd23f', '캡슐'); if (this.n === 5) mark({ x: BOAT.x, y: 40 }, '#c8ff4d', '배'); },
  end() { if (!this.on) return; this.on = false; save.tut = 3; store(); },
};
// 항구 탭은 필요해지는 순서대로 열린다
const tabOn = k => ({ gear: true, dex: save.dives > 0, skill: save.lv > 1, quest: save.dives > 1, port: save.dives > 2 })[k];
function guideHub() { // 지금 눌러야 할 것 하나만 반짝인다
  document.querySelectorAll('.nudge').forEach(e => e.classList.remove('nudge')); $('starts').hidden = !save.relay; if (save.dives > 3) return; const no = !Object.keys(save.up).length, el = save.dives && no && save.money >= 70 && tab === 'gear' ? document.querySelector('[data-up=tank]') : save.dives > 1 && points() > 0 && !Object.keys(save.sk).length ? document.querySelector('[data-tab=skill]') : $('go'); el?.classList.add('nudge');
}
const goalFirst = () => !save.dives ? '첫 잠수를 떠나자' : !Object.keys(save.up).length ? (save.money >= 70 ? '번 돈으로 산소통부터 강화하자' : '한 번 더 다녀오자') : !up('suit') ? (save.money < 500 ? `잠수복까지 ${won(500 - save.money)} 남았다. 사면 250m 아래가 열린다` : '잠수복을 사자. 250m 아래가 열린다') : '';
// 진행도는 그대로 두고 처음 하는 사람처럼 해본다. 새로고침하면 원래대로 돌아온다
function tryNew() { slotKey = KEY + '_try'; const s = fresh(); s.fx1 = 1; s.set = { ...save.set }; save = s; fixSet(); store(); tab = 'gear'; AQ.view = false; show('menu', false); hub(); $('tryb').hidden = false; }
