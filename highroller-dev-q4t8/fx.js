// 오량 하이롤러 — 배경 셰이더 · 파티클 · 효과음
// ───────────────────────── 배경 (WebGL 소용돌이 물감) ─────────────────────────
export const BG = (() => {
  const cv = document.getElementById('bg');
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  let prog, uT, uR, uK, uA, uB, uC, k = 0, kT = 0, t0 = performance.now();
  const col = { a: [0.07, 0.10, 0.20], b: [0.30, 0.12, 0.42], c: [0.95, 0.35, 0.45] }, tgt = JSON.parse(JSON.stringify(col));
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform float t,k;uniform vec2 r;uniform vec3 A,B,C;
    void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/r.y*1.15;float d=length(uv);
      float sp=.06+k*.05;float a=t*sp;uv=mat2(cos(a+d*1.2),-sin(a+d*1.2),sin(a+d*1.2),cos(a+d*1.2))*uv;
      vec2 q=uv*2.2;for(int i=0;i<5;i++){float fi=float(i);q+=vec2(sin(q.y*1.3+t*.21+fi*1.7),cos(q.x*1.2-t*.17+fi*2.3))*.42;}
      float v=sin(q.x*.9)+cos(q.y*1.1);
      vec3 col=mix(A,B,smoothstep(-1.4,1.2,v));col=mix(col,C,smoothstep(.9,2.,v)*(.55+k*.6));
      float px=floor(gl_FragCoord.y/3.);col*=.94+.06*mod(px,2.);
      col*=1.-.55*smoothstep(.35,1.25,d);col+=k*.05*C;
      gl_FragColor=vec4(col,1.);}`;
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uT = gl.getUniformLocation(prog, 't'); uR = gl.getUniformLocation(prog, 'r'); uK = gl.getUniformLocation(prog, 'k');
    uA = gl.getUniformLocation(prog, 'A'); uB = gl.getUniformLocation(prog, 'B'); uC = gl.getUniformLocation(prog, 'C');
  }
  function resize() { const s = 0.5; cv.width = Math.max(2, innerWidth * s | 0); cv.height = Math.max(2, innerHeight * s | 0); if (gl) gl.viewport(0, 0, cv.width, cv.height); }
  addEventListener('resize', resize); resize();
  function frame(dt) {
    if (!gl) return;
    k += (kT - k) * Math.min(1, dt * 3); kT *= Math.pow(0.4, dt);
    for (const n of 'abc') for (let i = 0; i < 3; i++) col[n][i] += (tgt[n][i] - col[n][i]) * Math.min(1, dt * 1.5);
    gl.uniform1f(uT, (performance.now() - t0) / 1000); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uK, k);
    gl.uniform3fv(uA, col.a); gl.uniform3fv(uB, col.b); gl.uniform3fv(uC, col.c);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  return {
    frame,
    pulse(v) { kT = Math.min(2.2, kT + v); },
    theme(a, b, c) { tgt.a = hex(a); tgt.b = hex(b); tgt.c = hex(c); },
  };
})();

// ───────────────────────── 파티클 ─────────────────────────
export const FX = (() => {
  const cv = document.getElementById('fx'), g = cv.getContext('2d'); const P = [];
  let dpr = 1;
  function resize() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  addEventListener('resize', resize); resize();
  function burst(x, y, n, color, spd = 260, size = 4, up = 0) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = spd * (0.35 + Math.random() * 0.75); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: 0.5 + Math.random() * 0.5, t: 0, s: size * (0.6 + Math.random() * 0.8), c: color, sq: Math.random() < 0.5 }); }
  }
  function embers(rect, n, color) { for (let i = 0; i < n; i++) P.push({ x: rect.left + Math.random() * rect.width, y: rect.top + rect.height * (0.4 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 40, vy: -120 - Math.random() * 180, life: 0.6 + Math.random() * 0.6, t: 0, s: 3 + Math.random() * 4, c: color, sq: true, fl: 1 }); }
  function frame(dt) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (!p.fl) { p.vy += 520 * dt; p.vx *= Math.pow(0.3, dt); } else p.vx += Math.sin(p.t * 9 + i) * 40 * dt;
      const a = 1 - p.t / p.life; g.globalAlpha = a; g.fillStyle = p.c; const s = p.s * (p.fl ? a : 1);
      if (p.sq) g.fillRect(p.x - s / 2, p.y - s / 2, s, s); else { g.beginPath(); g.arc(p.x, p.y, s / 2, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  return { burst, embers, frame };
})();

// ───────────────────────── 효과음 (WebAudio로 직접 합성) ─────────────────────────
export const SFX = (() => {
  let ac = null, out = null, on = true, rev = null;
  try { on = localStorage.getItem('hr-snd') !== '0'; } catch (e) {}
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = 0.55; out.connect(comp);
      // 짧은 잔향
      const len = ac.sampleRate * 1.2 | 0, buf = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      rev = ac.createConvolver(); rev.buffer = buf; const rg = ac.createGain(); rg.gain.value = 0.22; rev.connect(rg); rg.connect(out);
    } catch (e) { ac = null; }
  }
  addEventListener('pointerdown', init, { capture: true }); addEventListener('keydown', init, { capture: true });
  let nb = null;
  const noise = () => { if (nb) return nb; const n = ac.sampleRate | 0; nb = ac.createBuffer(1, n, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return nb; };
  function tone(t, f, f2, len, vol, type = 'sine', att = 0.004, wet = 0.3) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); if (wet && rev) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); }
    o.start(t); o.stop(t + len + 0.05);
  }
  function nz(t, len, f, f2, vol, type = 'bandpass', q = 1, wet = 0.2) {
    const s = ac.createBufferSource(); s.buffer = noise(); s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + len);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(fl); fl.connect(g); g.connect(out); if (wet && rev) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); }
    s.start(t); s.stop(t + len + 0.05);
  }
  // 펜타토닉으로 올라가는 칩 소리
  const PENTA = [0, 2, 4, 7, 9];
  const note = n => 523.25 * Math.pow(2, (Math.floor(n / 5) * 12 + PENTA[((n % 5) + 5) % 5]) / 12);
  const S = {
    select(up) { const t = ac.currentTime; tone(t, up ? 900 : 700, up ? 1200 : 520, 0.06, 0.12, 'triangle', 0.002, 0); nz(t, 0.03, 4000, 2000, 0.05, 'highpass'); },
    hover() { const t = ac.currentTime; tone(t, 1600, 1500, 0.025, 0.025, 'sine', 0.001, 0); },
    deal(i = 0) { const t = ac.currentTime; nz(t, 0.09, 1800 + i * 80, 5000, 0.14, 'bandpass', 0.8, 0); tone(t, 180, 120, 0.05, 0.05, 'sine', 0.002, 0); },
    chip(step) { const t = ac.currentTime, f = note(Math.min(step, 14)); tone(t, f, f, 0.22, 0.16, 'triangle', 0.002, 0.35); tone(t, f * 2, f * 2, 0.1, 0.05, 'sine', 0.002, 0.2); nz(t, 0.02, 6000, 3000, 0.06, 'highpass', 1, 0); },
    mult(step) { const t = ac.currentTime, f = note(Math.min(step, 14)) / 2; tone(t, f, f * 1.02, 0.25, 0.13, 'sawtooth', 0.004, 0.35); tone(t, f * 1.5, f * 1.5, 0.2, 0.07, 'square', 0.004, 0.2); tone(t, 90, 60, 0.12, 0.25, 'sine', 0.002, 0); },
    xmult() { const t = ac.currentTime; tone(t, 70, 40, 0.5, 0.6, 'sine', 0.003, 0); nz(t, 0.35, 300, 3500, 0.22, 'bandpass', 1.2, 0.4); tone(t + 0.02, 220, 440, 0.3, 0.12, 'sawtooth', 0.01, 0.4); tone(t + 0.02, 330, 660, 0.3, 0.08, 'sawtooth', 0.01, 0.4); },
    money() { const t = ac.currentTime; tone(t, 1318, 1318, 0.12, 0.1, 'square', 0.002, 0.2); tone(t + 0.06, 1760, 1760, 0.22, 0.1, 'square', 0.002, 0.3); },
    retrig() { const t = ac.currentTime; tone(t, 600, 1400, 0.15, 0.1, 'triangle', 0.003, 0.3); },
    nope() { const t = ac.currentTime; tone(t, 240, 160, 0.18, 0.14, 'square', 0.003, 0); },
    total(big) { const t = ac.currentTime; tone(t, 110, 45, 0.7, 0.75, 'sine', 0.002, 0); nz(t, 0.5, 6000, 900, 0.3, 'lowpass', 0.7, 0.4); for (const [i, f] of [[0, 261.6], [1, 329.6], [2, 392], [3, 523.3]]) tone(t + 0.01 + i * 0.012, f, f, 0.9 + big * 0.3, 0.06 + big * 0.02, 'sawtooth', 0.01, 0.5); },
    fire() { const t = ac.currentTime; nz(t, 1.2, 400, 1800, 0.25, 'bandpass', 0.6, 0.3); tone(t, 55, 40, 1.0, 0.4, 'sine', 0.01, 0); },
    win() { const t = ac.currentTime; [523.3, 659.3, 784, 1046.5].forEach((f, i) => { tone(t + i * 0.09, f, f, 0.5, 0.12, 'square', 0.003, 0.4); tone(t + i * 0.09, f / 2, f / 2, 0.5, 0.08, 'triangle', 0.003, 0.3); }); },
    lose() { const t = ac.currentTime; [392, 311, 261.6, 196].forEach((f, i) => tone(t + i * 0.16, f, f * 0.97, 0.45, 0.12, 'triangle', 0.005, 0.4)); },
    buy() { S.money(); const t = ac.currentTime; nz(t, 0.08, 3000, 6000, 0.08, 'bandpass', 2, 0); },
    sell() { const t = ac.currentTime; tone(t, 1760, 1318, 0.15, 0.1, 'square', 0.002, 0.2); },
    whoosh() { const t = ac.currentTime; nz(t, 0.25, 600, 4000, 0.18, 'bandpass', 1.2, 0.2); },
    glass() { const t = ac.currentTime; for (let i = 0; i < 6; i++) tone(t + i * 0.02, 2000 + Math.random() * 3000, 1500, 0.15, 0.05, 'sine', 0.001, 0.4); nz(t, 0.3, 8000, 3000, 0.2, 'highpass', 1, 0.3); },
    level() { const t = ac.currentTime; [523.3, 784, 1046.5, 1568].forEach((f, i) => tone(t + i * 0.05, f, f, 0.35, 0.1, 'triangle', 0.003, 0.5)); },
    boss() { const t = ac.currentTime; tone(t, 65, 50, 1.4, 0.5, 'sawtooth', 0.05, 0.5); tone(t, 98, 75, 1.4, 0.3, 'sawtooth', 0.05, 0.5); nz(t, 1.2, 200, 80, 0.2, 'lowpass', 1, 0.5); },
  };
  return {
    play(k, ...a) { if (!on) return; init(); if (!ac || !S[k]) return; try { S[k](...a); } catch (e) {} },
    get on() { return on; }, set on(v) { on = v; try { localStorage.setItem('hr-snd', v ? '1' : '0'); } catch (e) {} },
  };
})();
