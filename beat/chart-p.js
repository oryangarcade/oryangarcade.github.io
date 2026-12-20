/* 오량 비트 · 브라우저용 자동 채보 (내 노래용)
   BPM 추정 → 16분음표 그리드 보정 → 난이도별(e/n/h/x) 채보 + 롱노트 + 동시치기
   window.BeatChart.analyze(AudioBuffer, onProgress) -> {bpm, off, A}
   window.BeatChart.make(A, bpm, off, keys) -> {charts:{e,n,h,x}, lv, cnt}  (keys: 4/6/8) */
(function () {
'use strict';
const SR = 22050, HOP = 256, FT = HOP / SR;
const DIFS = ['e', 'n', 'h', 'x'];
const CF = {
  e: { fill: .22, cap: 2.2, jump: 0,   hold: .14, gap: 3, minhold: .45, mxrun: 0 },
  n: { fill: .42, cap: 3.8, jump: .05, hold: .12, gap: 2, minhold: .4,  mxrun: 0 },
  h: { fill: .66, cap: 6.2, jump: .12, hold: .10, gap: 1, minhold: .32, mxrun: 4 },
  x: { fill: .90, cap: 9.0, jump: .20, hold: .10, gap: 1, minhold: .3,  mxrun: 12 }
};
const LVR = { e: [1, 7], n: [4, 11], h: [8, 16], x: [12, 20] };
const KEYMUL = { 4: 1, 6: 1.15, 8: 1.3 }; // 키 수가 늘면 노트 수/레벨도 조금 올림
const yieldUI = () => new Promise(r => setTimeout(r, 0));

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

async function render(buf, type, f, q) {
  const len = Math.max(SR, Math.floor(buf.duration * SR));
  const oc = new OfflineAudioContext(1, len, SR), s = oc.createBufferSource();
  s.buffer = buf; const fl = oc.createBiquadFilter(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q;
  s.connect(fl); fl.connect(oc.destination); s.start();
  return (await oc.startRendering()).getChannelData(0);
}
function frames(a) { // 프레임별 RMS
  const n = Math.floor(a.length / HOP), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * HOP, e = j + HOP; j < e; j++) s += a[j] * a[j]; o[i] = Math.sqrt(s / HOP); }
  return o;
}
function flux(r) { // 로그 압축 후 양의 변화량
  const n = r.length, o = new Float32Array(n); let prev = Math.log(1 + r[0] * 60);
  for (let i = 1; i < n; i++) { const l = Math.log(1 + r[i] * 60); o[i] = Math.max(0, l - prev); prev = l; }
  return o;
}
function smooth(a, w) { const n = a.length, o = new Float32Array(n), h = w >> 1, ps = new Float64Array(n + 1); for (let i = 0; i < n; i++) ps[i + 1] = ps[i] + a[i]; for (let i = 0; i < n; i++) { const x = Math.max(0, i - h), y = Math.min(n, i + h + 1); o[i] = (ps[y] - ps[x]) / (y - x); } return o; }
function interp(a, t) { const x = t / FT, i = Math.floor(x); if (i < 0 || i >= a.length - 1) return 0; return a[i] + (a[i + 1] - a[i]) * (x - i); }

async function analyze(buf, prog) {
  const P = prog || (() => {});
  P('저음 분석 중…'); const lo = await render(buf, 'lowpass', 200); await yieldUI();
  P('중음 분석 중…'); const mid = await render(buf, 'bandpass', 1000, .5); await yieldUI();
  P('고음 분석 중…'); const hi = await render(buf, 'highpass', 3000); await yieldUI();
  const rl = frames(lo), rm = frames(mid), rh = frames(hi), n = Math.min(rl.length, rm.length, rh.length);
  const fl = flux(rl), fm = flux(rm), fh = flux(rh), env = new Float32Array(n);
  for (let i = 0; i < n; i++) env[i] = fl[i] * 1.0 + fm[i] * 1.2 + fh[i] * .9;
  const sus = smooth(rm, 5), tot = new Float32Array(n);
  for (let i = 0; i < n; i++) tot[i] = rl[i] + rm[i] + rh[i];
  const sorted = Float32Array.from(env).sort(), p90 = sorted[Math.floor(n * .9)] || 1;
  return { env, fl: fl.slice(0, n), fm: fm.slice(0, n), fh: fh.slice(0, n), sus, tot: smooth(tot, 40), n, dur: buf.duration, p90 };
}

/* BPM 추정: 후보 템포마다 '박자 위치 에너지 − 박자 사이 에너지' 대비로 채점 → 격자 미세 보정 */
function fitGrid(A) {
  const env = A.env, dur = A.dur, n = A.n;
  let mean = 0; for (let i = 0; i < n; i++) mean += env[i]; mean /= n;
  const at = t => interp(env, t);
  const T0 = 1, T1 = Math.max(T0 + 5, Math.min(dur - 1, 150)); // 앞 150초면 충분
  const combo = (b, off) => { // on: 정박, h: 반박, q: 16분 위치(1/4·3/4) — 정답 템포면 q가 조용하고 on이 큼
    const bt = 60 / b; let on = 0, h = 0, q = 0, c = 0;
    for (let t = T0 + off; t < T1; t += bt) { on += at(t); h += at(t + bt / 2); q += at(t + bt / 4) + at(t + bt * 3 / 4); c++; }
    return c ? (on + .5 * h - .45 * q) / c : -1;
  };
  const cand = [];
  for (let b = 70; b <= 200; b += .5) {
    const bt = 60 / b; let best = -1e9, bo = 0;
    for (let k = 0; k < 32; k++) { const o = bt * k / 32, sc = combo(b, o); if (sc > best) { best = sc; bo = o; } }
    // 아주 느리거나 빠른 템포는 살짝 불리하게 (넓은 범위)
    const pri = Math.exp(-Math.pow(Math.log(b / 128), 2) / (2 * .55 * .55));
    cand.push({ b, s: best * (.75 + .25 * pri), o: bo });
  }
  cand.sort((x, y) => y.s - x.s);
  let bb = cand[0].b;
  // 2배/절반 후보끼리는 더 빠른 쪽이 비슷하게 좋으면 빠른 쪽(리듬게임은 정박이 촘촘한 게 자연스러움)
  const near = r => cand.find(c => Math.abs(c.b - bb * r) <= 1.2);
  const dbl = bb * 2 <= 200 ? near(2) : null; if (dbl && dbl.s > cand[0].s * .9) bb = dbl.b;
  if (bb > 185) bb /= 2;
  let bs = -1, bbpm = bb, boff = 0;
  for (let b = bb * .985; b <= bb * 1.015; b += bb * .0005) {
    const step = 60 / b / 4;
    for (let k = 0; k < 24; k++) {
      const off = step * k / 24; let s = 0, c = 0;
      for (let t = off, g = 0; t < dur - 1; t += step, g++) { s += at(t) * (g % 4 === 0 ? 1.6 : g % 2 === 0 ? 1.15 : 1); c++; }
      s /= Math.max(1, c); if (s > bs) { bs = s; bbpm = b; boff = off; }
    }
  }
  return { bpm: bbpm, off: boff };
}

function localNorm(x, win) { // 이동 평균 대비 비율
  const n = x.length, o = new Float32Array(n), h = win >> 1; const ps = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) ps[i + 1] = ps[i] + x[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - h), b = Math.min(n, i + h + 1); o[i] = x[i] / ((ps[b] - ps[a]) / (b - a) + 1e-6); }
  return o;
}

function sustainLen(A, t0) {
  const i0 = Math.floor(t0 / FT), s = A.sus;
  if (i0 + 20 >= s.length) return 0;
  let pk = 0; for (let j = i0 + 3; j < i0 + 14; j++) pk = Math.max(pk, s[j]);
  if (pk <= 1e-4) return 0;
  let j = i0 + 14;
  while (j < s.length - 1) {
    if (s[j] < pk * .55) break;
    if (A.env[j] > A.p90 * 1.3 && j - i0 > 16) break;
    j++;
  }
  return (j - i0) * FT;
}

function pairsFor(K, d) {
  const P = [];
  for (let i = 0; i < K / 2; i++) P.push([i, K - 1 - i]);           // 좌우 대칭
  for (let i = 0; i + 2 < K; i += 2) { P.push([i, i + 2]); P.push([K - 1 - i - 2, K - 1 - i]); }
  if (d !== 'n') for (let i = 0; i + 1 < K; i += 2) P.push([i, i + 1]);  // 같은 손 인접
  return P.map(p => p[0] < p[1] ? p : [p[1], p[0]]);
}

function makeOne(A, bpm, off, d, K, rnd) {
  const c = CF[d], km = KEYMUL[K] || 1, step = 60 / bpm / 4, dur = A.dur;
  const nslot = Math.max(0, Math.floor((dur - 1.5 - off) / step));
  const T = new Float64Array(nslot), sidx = new Int32Array(nslot);
  for (let k = 0; k < nslot; k++) { T[k] = off + k * step; sidx[k] = Math.min(A.n - 1, Math.round(T[k] / FT)); }
  const hw = Math.max(1, Math.floor(step / FT / 2));
  const smax = a => { const o = new Float32Array(nslot); for (let k = 0; k < nslot; k++) { let m = 0; for (let j = Math.max(0, sidx[k] - hw); j <= Math.min(A.n - 1, sidx[k] + hw); j++) if (a[j] > m) m = a[j]; o[k] = m; } return o; };
  const sA = smax(A.env), sL = smax(A.fl), sM = smax(A.fm), sH = smax(A.fh), rel = localNorm(sA, 200);
  const score = new Float32Array(nslot);
  for (let k = 0; k < nslot; k++) score[k] = rel[k] + (k % 4 === 0 ? .45 : k % 4 === 2 ? .25 : 0) + (k % 16 === 0 ? .3 : 0) + rnd() * .05;
  // 활성 구간
  const tv = Float32Array.from(A.tot).sort(); const med = tv[Math.floor(tv.length * .6)] || 0, thr = med * .25;
  const active = new Uint8Array(nslot); let na = 0;
  for (let k = 0; k < nslot; k++) if (A.tot[sidx[k]] > thr && T[k] > 1.8 && T[k] < dur - 1.5) { active[k] = 1; na++; }
  const KK = Math.floor(Math.min(c.fill * na * km, c.cap * km * Math.max(1, na * step)));
  const order = Array.from({ length: nslot }, (_, i) => i).sort((a, b) => score[b] - score[a]);
  const occ = new Uint8Array(nslot), ch = [];
  for (const k of order) {
    if (ch.length >= KK) break; if (!active[k]) continue;
    let bad = false; for (let j = Math.max(0, k - c.gap + 1); j < Math.min(nslot, k + c.gap); j++) if (occ[j]) { bad = true; break; }
    if (bad) continue;
    if (c.mxrun) { let r = 1, j = k - 1; while (j >= 0 && occ[j]) { r++; j--; } j = k + 1; while (j < nslot && occ[j]) { r++; j++; } if (r > c.mxrun) continue; }
    occ[k] = 1; ch.push(k);
  }
  ch.sort((a, b) => a - b);
  // 롱노트 후보
  let cand = [];
  const addCand = mul => { for (const k of ch) { if (k % 2) continue; const L = Math.min(4, sustainLen(A, T[k])); if (L >= c.minhold * mul) cand.push([L, k]); } };
  addCand(1); const want = Math.floor(ch.length * c.hold);
  if (cand.length < want) { cand = []; addCand(.7); }
  cand.sort((a, b) => b[0] - a[0]);
  const taken = [];
  for (const [L, k] of cand) {
    if (taken.length >= want) break;
    let e = k + Math.floor(L / step); e -= e % 2; if (e - k < 2) continue;
    if (taken.some(([a, b]) => !(e + 2 < a || k > b + 2))) continue;
    taken.push([k, e]);
  }
  const holds = new Map(taken);
  // 레인 배정
  const cen = ch.map(k => (sM[k] + 2.2 * sH[k]) / (sL[k] + sM[k] + sH[k] + 1e-6)), cs = Float32Array.from(cen).sort();
  const rankOf = v => { let lo = 0, hi = cs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (cs[m] < v) lo = m + 1; else hi = m; } return lo / Math.max(1, cs.length); };
  const free = new Array(K).fill(-1), half = K / 2, notes = [];
  let lastLane = -1, lastSlot = -99, lastHand = -1, run = 0;
  const jt = Math.floor(ch.length * c.jump), jc = new Set();
  if (c.jump > 0) { const pr = ch.filter(k => k % 2 === 0 && !holds.has(k)).sort((a, b) => rel[b] - rel[a]); for (const k of pr) { if (jc.size >= jt) break; let near = false; for (const j of jc) if (Math.abs(k - j) < 5) near = true; if (!near) jc.add(k); } }
  const PR = pairsFor(K, d);
  ch.forEach((k, idx) => {
    const ms = Math.round(T[k] * 1000) + 8, holdActive = free.some(f => f > k);
    const fr = []; for (let l = 0; l < K; l++) if (free[l] <= k) fr.push(l);
    if (!fr.length) return;
    let pref = Math.min(K - 1, Math.floor(rankOf(cen[idx]) * K)); if (rnd() < .5) pref = K - 1 - pref;
    const gk = k - lastSlot; let bl = -1, bs = -1e9;
    for (const l of fr) {
      let s = rnd() * 1.2 - Math.abs(l - pref) * .35 * (4 / K);
      if (l === lastLane) s -= gk <= 2 ? 3 : gk <= 4 ? 1 : .2;
      const hd = l < half ? 0 : 1;
      if (gk <= 2) { if (hd !== lastHand) s += .7; else if (run >= 2) s -= 1.5; }
      if (s > bs) { bs = s; bl = l; }
    }
    const hd = bl < half ? 0 : 1; run = hd === lastHand ? run + 1 : 1; lastHand = hd; lastLane = bl; lastSlot = k;
    if (holds.has(k)) { const e = holds.get(k); free[bl] = e + 2; notes.push([ms, bl, Math.round((T[Math.min(e, nslot - 1)] - T[k]) * 1000)]); }
    else { notes.push([ms, bl]); free[bl] = k + 1; }
    if (jc.has(k) && !holds.has(k) && !holdActive) {
      const ok = PR.filter(p => p.includes(bl) && p.every(o => o === bl || free[o] <= k));
      if (ok.length) { const p = ok[Math.floor(rnd() * ok.length)], o = p[0] === bl ? p[1] : p[0]; notes.push([ms, o]); free[o] = k + 1; }
    }
  });
  notes.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return notes;
}

function effLevel(notes) {
  if (!notes.length) return 0;
  const ts = notes.map(n => n[0] / 1000), act = Math.max(10, ts[ts.length - 1] - ts[0]), avg = notes.length / act;
  let pk = 0; for (let s = ts[0]; s < Math.max(ts[0] + 1, ts[ts.length - 1] - 5); s += 1) { let c = 0; for (const t of ts) if (t >= s && t < s + 5) c++; pk = Math.max(pk, c / 5); }
  return .5 * avg + .5 * pk * .8 + 1.2 * notes.filter(n => n.length > 2).length / notes.length;
}

function make(A, bpm, off, keys, seed) {
  const K = keys || 4, charts = {}, lv = {}, cnt = {}; let prev = 0;
  DIFS.forEach((d, i) => {
    const nt = makeOne(A, bpm, off, d, K, rng((seed || 12345) + i * 977 + K));
    charts[d] = nt;
    let v = Math.round(.4 + effLevel(nt) * 2.0) + (K === 6 ? 1 : K === 8 ? 2 : 0); v = Math.max(LVR[d][0], Math.min(LVR[d][1], v));
    if (d !== 'e') v = Math.max(v, prev + 1); lv[d] = Math.min(20, v); prev = lv[d];
    cnt[d] = nt.length + nt.filter(n => n.length > 2).length;
  });
  return { charts, lv, cnt };
}

window.BeatChart = { analyze, fitGrid, make, DIFS };
})();
