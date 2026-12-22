// LIGHTS OUT — 배경 음악 재생 (직접 작곡해서 미리 구운 파일)
'use strict';
const MUS = (() => {
  const LOOP = { title: 58.1818, day: 91.4286, night: 62.9508, boss: 40 }, FILES = { title: ['title'], day: ['day'], night: ['night1', 'night2'], boss: ['boss'] }, LV = { title: .75, day: .62, night: .62, boss: .72 };
  let ac = null, master = null, lp = null, cur = '', want = '', b = null, x = 0; const buf = new Map();
  function load(n) { if (!buf.has(n)) { buf.set(n, fetch('music/' + n + '.mp3?v=1').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(d => new Promise((ok, no) => ac.decodeAudioData(d, ok, no))).catch(e => { buf.delete(n); throw e; })); if (buf.size > 5) buf.delete(buf.keys().next().value); } return buf.get(n); }
  const pre = { title: 'day', day: 'night', night: 'boss' };
  async function play(n) {
    if (n === want) return; want = n; if (!ac) { ac = SND.ctx(); if (!ac) { want = cur; return; } master = ac.createGain(); master.gain.value = 0; lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; master.connect(lp); lp.connect(ac.destination); }
    let L = []; if (n) { try { L = await Promise.all(FILES[n].map(load)); } catch (e) { if (want === n) setTimeout(() => { if (want === n) want = cur; }, 4000); return; } if (want !== n) return; }
    const t = ac.currentTime + .03, fast = n === 'boss'; if (b) { const o = b; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fast ? .2 : .6); o.s.forEach(q => q.stop(t + 4)); }
    cur = n; b = null; if (!n) return; b = { g: ac.createGain(), s: [], v: [] }; b.g.gain.value = 0; b.g.gain.setTargetAtTime(LV[n], t + (fast ? 0 : .25), fast ? .06 : .6); b.g.connect(master);
    L.forEach((d, i) => { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = d; s.loop = true; s.loopStart = .4; s.loopEnd = .4 + LOOP[n]; v.gain.value = i ? 0 : 1; s.connect(v); v.connect(b.g); s.start(t, .5); b.s.push(s); b.v.push(v); });
    if (pre[n]) FILES[pre[n]].forEach(f => load(f).catch(() => {}));
  }
  return {
    play, vol() { if (master) master.gain.setTargetAtTime(SND.on ? OPT.mus : 0, ac.currentTime, .08); }, get cur() { return cur; }, get x() { return x; },
    auto() {
      let n = ''; if (!$('title').hidden) n = $('press').hidden ? 'title' : ''; else if (!$('lobby').hidden || over) n = 'title'; else if (running) n = phase === 'day' ? 'day' : Z.some(z => z.hp > 0 && isB(z.t)) ? 'boss' : 'night';
      if (ENDING.on) n = 'title'; else if (STY.dk) n = ''; else if (STY.fin) n = 'boss'; play(n); let c = 0; if (running && phase === 'night') for (const z of Z) if (z.hp > 0) c += dist(z.x, z.y, P.x, P.y) < 13 || dist(z.x, z.y, gen.x, gen.y) < 11 ? 1 : .15; x = lerp(x, clamp(c / 14 + (running && gen.hp < gen.max * .35 ? .4 : 0), 0, 1), .2);
      if (!ac) return; if (b && b.v[1]) { b.v[0].gain.setTargetAtTime(Math.cos(x * Math.PI / 2), ac.currentTime, .4); b.v[1].gain.setTargetAtTime(Math.sin(x * Math.PI / 2), ac.currentTime, .4); } lp.frequency.setTargetAtTime(menuPause ? 450 : 20000, ac.currentTime, .12); this.vol();
    },
  };
})();
setInterval(() => { try { MUS.auto(); } catch (e) {} }, 350);
document.addEventListener('visibilitychange', () => { const c = MUS.cur && SND.ctx(); if (!c) return; if (document.hidden && ROLE === 'solo') c.suspend(); else c.resume(); });
