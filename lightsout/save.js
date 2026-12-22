// LIGHTS OUT — 이어하기: 혼자 하기에서 낮 동안 자동 저장 (밤에 나가면 그날 해 지기 직전부터)
'use strict';
const RUN = (() => {
  const KEY = 'nf-run', PF = ['ch', 'hp', 'max', 'w', 'own', 'lv', 'ammo', 'gren', 'tl', 'tool', 'x', 'y', 'sk'], OT = Object.keys(OBJ), r2 = v => Math.round(v * 100) / 100; let seed = 1, pk = 0, t = 0, loading = false;
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 1 && d.day >= 2 && CH[d.P.ch] ? d : null; } catch (e) { return null; } };
  const wipe = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
  const can = () => running && !over && ROLE === 'solo' && phase === 'day' && day >= 2 && P.dead <= 0 && !TUT.on && !STY.fin && !(typeof TST !== 'undefined' && TST);
  function save() {
    if (!can()) return false; const st = [], ob = []; for (let i = 0; i < MW * MH; i++) { const s = struct[i], o = obj[i]; if (s && s.type !== 'drone' && !(s.type === 'gate' && s.i0 !== i)) st.push([i, s.type, Math.round(s.hp), Math.round(s.max), s.lv, s.o | 0]); if (o) ob.push(i, OT.indexOf(o.type), Math.ceil(o.hp)); }
    const p = {}; for (const k of PF) p[k] = P[k]; p.x = r2(P.x); p.y = r2(P.y);
    const d = { v: 1, at: Date.now(), seed, day, pt: r2(phaseT), da: dropAt, res, perk, tm, gen: [gen.hp, gen.max], kills, diff, won, P: p, st, ob, ST: { ...ST, el: Date.now() - ST.t0 }, sty: STY.dump(), pk: pk ? 1 : 0, dr: drop0() };
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  const drop0 = () => window.__nf && __nf.drop ? [r2(__nf.drop.x), r2(__nf.drop.y)] : 0;
  function load() {
    const d = read(); if (!d) return; loading = true; try { SND.play('pick'); SND.amb(false); ROLE = 'solo'; $('title').hidden = true; $('hud').hidden = false; diff = d.diff; newGame(d.seed); } finally { loading = false; } TUT.stop();
    day = d.day; phase = 'day'; phaseT = Math.max(12, d.pt); dropAt = d.da; res = d.res; perk = d.perk; tm = d.tm; gen.hp = d.gen[0]; gen.max = d.gen[1]; kills = d.kills; won = d.won; Object.assign(P, d.P); P.vx = P.vy = 0; P.rlT = P.fireT = 0; P.inv = 2;
    obj.fill(null); for (let i = 0; i < d.ob.length; i += 3) { const ty = OT[d.ob[i + 1]]; if (ty) obj[d.ob[i]] = { type: ty, hp: d.ob[i + 2], max: OBJ[ty].hp, hitT: 0, var: Math.random() }; }
    struct.fill(null); for (const [i, ty, hp, max, lv, o] of d.st) if (BK[ty]) putStruct({ type: ty, hp, max, hitT: 0, ang: -Math.PI / 2, fireT: 0, born: 1, lv }, i % MW, (i / MW) | 0, o);
    ST = { ...newStat(), ...d.ST, t0: Date.now() - (d.ST.el || 0) }; STY.load(d.sty); if (d.dr) drop = { x: d.dr[0], y: d.dr[1], h: 0, t: 0, landed: true };
    litCache.clear(); flowDirty = true; Z = []; dark = 0; hud(); buildBar(); banner(`${day}일차 이어하기`, '#ffd166', `발전기 ${Math.round(gen.hp / gen.max * 100)}% · 해 지기까지 ${Math.ceil(phaseT)}초`); if (d.pk) { pk = 1; setTimeout(offerPerk, 900); } last = performance.now();
  }
  const _ng = newGame; newGame = function (s) { if (!loading && s == null) s = Math.random() * 1e9 | 0; seed = s; pk = 0; _ng(s); };
  const _sd = startDay; startDay = function (f) { _sd(f); if (!f && !isG()) { pk = 1; setTimeout(save, 300); } };
  const _sn = startNight; startNight = function () { phaseT = 12; save(); phaseT = 0; _sn(); };
  const _go = gameOver; gameOver = function (w) { if (ROLE === 'solo' && !(typeof TST !== 'undefined' && TST)) wipe(); _go(w); };
  const _tt = toTitle; toTitle = function () { const was = running && !over && ROLE === 'solo'; save(); _tt(); if (was) { const d = read(); if (d && d.seed === seed) { d.ST.pn = ST.pn; d.ST.pk = ST.pk; d.ST.pw = ST.pw; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} } } drawMenu(); };
  const _dm = drawMenu; drawMenu = function () { _dm(); const d = read(), b = $('bCont'); b.hidden = !d; if (d) b.querySelector('small').textContent = `${d.day}일차 · ${CH[d.P.ch].n} · ${DIFF[d.diff].n}`; };
  setInterval(() => { if (pk === 1 && !$('perk').hidden) pk = 2; else if (pk === 2 && $('perk').hidden) { pk = 0; save(); } if ((t += .4) > 8) { t = 0; if (!menuPause && !paused) save(); } }, 400);
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  $('bCont').onclick = load; drawMenu(); return { save, load, read };
})();
