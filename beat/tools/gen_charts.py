#!/usr/bin/env python3
"""오량 비트 채보 생성기 (librosa).
사용: python3 beat/tools/gen_charts.py [곡id ...]   (인자 없으면 전곡)
- BPM 그리드(16분음표)에 온셋을 맞춰 4단계(e/n/h/x) 채보 생성
- 채보 형식: [ms, lane] 또는 롱노트 [ms, lane, 길이ms]
- songs.json 의 bpm / lv / cnt 도 같이 갱신
"""
import json, os, sys, hashlib
import numpy as np
import librosa

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SR, HOP, NFFT = 22050, 256, 1024
FT = HOP / SR
DIFS = ['e', 'n', 'h', 'x']
# 16분음표 슬롯 채움 비율 / 절대 노트수 상한(초당) / 동시치기 비율 / 롱노트 비율 / 최소 간격(슬롯) / 롱노트 최소 길이(초)
CFG = {
    'e': dict(fill=.22, cap=2.2, jump=0,   hold=.14, gap=3, minhold=.45),
    'n': dict(fill=.42, cap=3.8, jump=.05, hold=.12, gap=2, minhold=.4),
    'h': dict(fill=.66, cap=6.2, jump=.12, hold=.10, gap=1, minhold=.32),
    'x': dict(fill=.90, cap=9.0, jump=.20, hold=.10, gap=1, minhold=.3),
}
KEYMUL = {4: 1.0, 6: 1.12, 8: 1.25}   # 키 수가 늘면 노트 수 상한도 조금 올림


def pairs_for(K, d):
    P = [(i, K - 1 - i) for i in range(K // 2)]
    for i in range(0, K - 2, 2):
        P += [(i, i + 2), (K - 1 - i - 2, K - 1 - i)]
    if d != 'n':
        P += [(i, i + 1) for i in range(0, K - 1, 2)]
    return [tuple(sorted(p)) for p in P]


BIAS = 0.0  # 온셋 검출 지연 보정(초) — calibrate() 로 측정


def band_env(S, freqs, lo, hi):
    m = (freqs >= lo) & (freqs < hi)
    db = librosa.amplitude_to_db(S[m], ref=np.max)
    return librosa.onset.onset_strength(S=db, sr=SR, hop_length=HOP)


def analyze(path, bpm0=None):
    y, _ = librosa.load(path, sr=SR, mono=True)
    S = np.abs(librosa.stft(y, n_fft=NFFT, hop_length=HOP))
    fr = librosa.fft_frequencies(sr=SR, n_fft=NFFT)
    lo, mid, hi = band_env(S, fr, 20, 200), band_env(S, fr, 200, 2500), band_env(S, fr, 2500, 10000)
    n = min(len(lo), len(mid), len(hi))
    lo, mid, hi = lo[:n], mid[:n], hi[:n]
    env = lo * 1.0 + mid * 1.2 + hi * 0.9
    rms = librosa.feature.rms(S=S, frame_length=NFFT, hop_length=HOP)[0][:n]
    cent = librosa.feature.spectral_centroid(S=S, sr=SR)[0][:n]
    Sh, _ = librosa.decompose.hpss(S, margin=2.0)
    m = (fr >= 150) & (fr < 4000)
    harm = np.sqrt((Sh[m] ** 2).sum(0))[:n]
    harm = np.convolve(harm, np.ones(5) / 5, mode='same')
    return dict(harm=harm, y=y, env=env, lo=lo, mid=mid, hi=hi, rms=rms, cent=cent, n=n, dur=len(y) / SR)


def fit_grid(A, bpm_guess=None):
    """BPM 과 오프셋을 16분음표 격자에 온셋이 가장 잘 맞도록 미세 조정"""
    env = A['env']
    tempo, _ = librosa.beat.beat_track(onset_envelope=env, sr=SR, hop_length=HOP,
                                       start_bpm=bpm_guess or 120, tightness=120)
    bpm0 = float(np.atleast_1d(tempo)[0])
    if bpm0 < 70: bpm0 *= 2
    if bpm0 > 190: bpm0 /= 2
    ts = np.arange(len(env)) * FT
    best = (-1, bpm0, 0)
    for bpm in np.arange(bpm0 * .985, bpm0 * 1.015, bpm0 * .0004):
        step = 60 / bpm / 4
        for off in np.arange(0, step, step / 24):
            g = np.arange(off, A['dur'] - 1, step)
            # 박(4슬롯)마다 가중
            w = np.where(np.arange(len(g)) % 4 == 0, 1.6, np.where(np.arange(len(g)) % 2 == 0, 1.15, 1.0))
            sc = (np.interp(g, ts, env) * w).sum() / len(g)
            if sc > best[0]: best = (sc, bpm, off)
    return best[1], best[2]


def local_norm(x, win):
    win = max(1, min(win, len(x)))
    k = np.ones(win) / win
    m = np.convolve(x, k, mode='same')[:len(x)]
    return x / (m + 1e-6)


def build(A, bpm, off, d, rng, km=1.0):
    c = CFG[d]
    step = 60 / bpm / 4
    dur = A['dur']
    env, ts = A['env'], np.arange(A['n']) * FT
    nslot = int((dur - 1.5 - off) / step)
    t_slot = off + np.arange(nslot) * step - BIAS
    # 슬롯 강도: 슬롯 ±절반 구간의 최대 온셋
    sidx = np.clip(np.round((t_slot + BIAS) / FT).astype(int), 0, A['n'] - 1)
    hw = max(1, int(step / FT / 2))
    def smax(a):
        return np.array([a[max(0, i - hw):i + hw + 1].max() for i in sidx])
    s_all, s_lo, s_mid, s_hi = smax(env), smax(A['lo']), smax(A['mid']), smax(A['hi'])
    rel = local_norm(s_all, 200)
    pos = np.arange(nslot) % 4
    prior = np.where(pos == 0, .45, np.where(pos == 2, .25, 0.0)) + np.where(np.arange(nslot) % 16 == 0, .3, 0)
    score = rel + prior + rng.random(nslot) * .05
    # 활성 구간 (무음 제외)
    rm = np.convolve(A['rms'], np.ones(40) / 40, mode='same')
    thr = np.median(rm[rm > np.percentile(rm, 20)]) * .25
    active = (rm[sidx] > thr) & (t_slot > 1.8) & (t_slot < dur - 1.5)
    K = int(min(c['fill'] * km * active.sum(), c['cap'] * km * max(1, active.sum() * step)))
    order = np.argsort(-score)
    occ = np.zeros(nslot, bool)
    chosen = []
    for k in order:
        if len(chosen) >= K: break
        if not active[k]: continue
        a, b = max(0, k - c['gap'] + 1), min(nslot, k + c['gap'])
        if occ[a:b].any(): continue
        # 16분 연타는 너무 길게 이어지지 않게 (h: 최대 4연속, x: 최대 12연속)
        mx = {'h': 4, 'x': 12}.get(d, 0)
        if mx:
            r = 1; j = k - 1
            while j >= 0 and occ[j]: r += 1; j -= 1
            j = k + 1
            while j < nslot and occ[j]: r += 1; j += 1
            if r > mx: continue
        occ[k] = True; chosen.append(k)
    chosen.sort()
    return dict(step=step, t_slot=t_slot, nslot=nslot, chosen=chosen, score=score, rel=rel,
                s_lo=s_lo, s_mid=s_mid, s_hi=s_hi, cent=A['cent'][sidx], sidx=sidx)


def sustain_len(A, t0, step):
    """온셋 이후 하모닉(지속음) 에너지가 유지되는 시간(초) — 롱노트 후보"""
    h = A['harm']
    i0 = int(t0 / FT)
    if i0 + 20 >= len(h): return 0
    pk = h[i0 + 3:i0 + 14].max()
    if pk <= 0: return 0
    floor = np.percentile(h, 30)
    j = i0 + 14
    while j < len(h) - 1:
        if h[j] < max(pk * .5, floor): break
        if h[j] > h[j - 7] * 1.45 and h[j] > pk * .8 and j - i0 > 16: break  # 새 음
        j += 1
    return (j - i0) * FT


def make_chart(A, bpm, off, d, seed, keys=4):
    rng = np.random.default_rng(seed)
    c = CFG[d]
    B = build(A, bpm, off, d, rng, KEYMUL[keys])
    ch, step, T = B['chosen'], B['step'], B['t_slot']
    # --- 롱노트 후보 ---
    holds = {}  # slot -> 끝 슬롯
    cand = []
    for k in ch:
        if k % 2: continue
        L = min(4.0, sustain_len(A, T[k] + BIAS, step))
        if L >= c['minhold']: cand.append((L, k))
    cand.sort(reverse=True)
    want = int(len(ch) * c['hold'])
    if len(cand) < want:  # 지속음이 적은 곡은 기준을 낮춰 다시 찾기
        for k in ch:
            if k % 2: continue
            L = min(4.0, sustain_len(A, T[k] + BIAS, step))
            if L >= c['minhold'] * .7 and (L, k) not in cand: cand.append((L, k))
        cand.sort(reverse=True)
    busy_until = -1
    taken = []
    for L, k in cand:
        if len(taken) >= want: break
        e = k + int(L / step)
        e -= e % 2
        # 길이 정리: 다음 선택 슬롯과 겹치지 않도록 (다른 롱노트와도 겹침 금지)
        if e - k < 2: continue
        if any(not (e + 2 < a or k > b + 2) for a, b in taken): continue
        taken.append((k, e))
    holds = {k: e for k, e in taken}
    # --- 레인 배정 ---
    cs = np.sort(B['cent'][ch]) if len(ch) else np.array([0.0])
    notes = []
    lane_free = [-1] * keys      # 이 슬롯 이후부터 레인 사용 가능
    last_lane, last_slot, hand_run, last_hand = -1, -99, 0, -1
    jumps_done = 0
    jump_target = int(len(ch) * c['jump'] * keys / 4)
    # 동시치기 후보: 박 위의 강한 노트
    jcand = set()
    if c['jump'] > 0:
        pr = sorted([k for k in ch if k % 2 == 0 and k not in holds], key=lambda k: -B['rel'][k])
        pk = 0
        for k in pr:
            if len(jcand) >= jump_target: break
            if any(abs(k - j) < 5 for j in jcand): continue
            jcand.add(k)
    for k in ch:
        t_ms = int(round(T[k] * 1000))
        hold_active = any(lane_free[l] > k for l in range(keys))
        free = [l for l in range(keys) if lane_free[l] <= k]
        if not free: continue
        # 센터로이드 → 선호 레인
        cv = B['cent'][k]
        pref = min(keys - 1, int(np.searchsorted(cs, cv) / len(cs) * keys))
        if rng.random() < .5: pref = keys - 1 - pref
        gapk = k - last_slot
        best, bs = None, -1e9
        for l in free:
            s = rng.random() * 1.2 - abs(l - pref) * .35 * (4 / keys)
            if l == last_lane: s -= 3.0 if gapk <= 2 else (1.0 if gapk <= 4 else .2)
            hnd = 0 if l < keys / 2 else 1
            if gapk <= 2:
                if hnd != last_hand: s += .7
                elif hand_run >= 2: s -= 1.5
            if best is None or s > bs: best, bs = l, s
        lane = best
        hnd = 0 if lane < keys / 2 else 1
        hand_run = hand_run + 1 if hnd == last_hand else 1
        last_hand, last_lane, last_slot = hnd, lane, k
        if k in holds:
            e = holds[k]
            lane_free[lane] = e + 2
            notes.append([t_ms, lane, int(round((T[min(e, B['nslot'] - 1)] - T[k]) * 1000))])
        else:
            notes.append([t_ms, lane])
            lane_free[lane] = k + 1
        # 동시치기 (홀드 중에는 금지 → 최대 2키)
        if k in jcand and k not in holds and not hold_active:
            pairs = [p for p in pairs_for(keys, d) if lane in p and all(lane_free[o] <= k for o in p if o != lane)]
            if pairs:
                p = pairs[int(rng.integers(len(pairs)))]
                o = p[0] if p[1] == lane else p[1]
                notes.append([t_ms, o]); lane_free[o] = k + 1
    notes.sort(key=lambda n: (n[0], n[1]))
    return notes


def level(notes, dur, d):
    if not notes: return 1
    ts = np.array([n[0] for n in notes]) / 1000
    act = max(10, ts[-1] - ts[0])
    avg = len(notes) / act
    win = 5.0
    pk = max(((ts >= s) & (ts < s + win)).sum() / win for s in np.arange(ts[0], max(ts[0] + 1, ts[-1] - win), 1.0))
    holds = sum(1 for n in notes if len(n) > 2) / len(notes)
    eff = .5 * avg + .5 * pk * .8 + 1.2 * holds
    return eff


def calibrate():
    """합성 클릭으로 온셋 검출 지연 측정"""
    global BIAS
    sr = SR; y = np.zeros(sr * 12, np.float32)
    rng = np.random.default_rng(1)
    times = np.arange(1.0, 11.0, .5)
    for t in times:
        i = int(t * sr); y[i:i + 600] += (rng.standard_normal(600) * np.exp(-np.arange(600) / 120)).astype(np.float32) * .8
    S = np.abs(librosa.stft(y, n_fft=NFFT, hop_length=HOP))
    fr = librosa.fft_frequencies(sr=SR, n_fft=NFFT)
    e = band_env(S, fr, 20, 10000)
    pk = librosa.util.peak_pick(e, pre_max=3, post_max=3, pre_avg=5, post_avg=5, delta=.3, wait=10)
    dt = [(p * FT) - times[np.argmin(abs(times - p * FT))] for p in pk]
    return float(np.median(dt))


def main():
    global BIAS
    BIAS = calibrate()
    print('검출 지연 보정: %.1fms' % (BIAS * 1000))
    sj = json.load(open(os.path.join(ROOT, 'songs.json')))
    ids = sys.argv[1:] or [s['id'] for s in sj['songs']]
    for s in sj['songs']:
        if s['id'] not in ids: continue
        A = analyze(os.path.join(ROOT, 'songs', s['id'] + '.mp3'), s.get('bpm'))
        bpm, off = fit_grid(A, s.get('bpm'))
        seed = int(hashlib.md5(s['id'].encode()).hexdigest()[:8], 16)
        outs, lvs, cnts = {}, {}, {}
        for K in (4, 6, 8):
            out, effs = {}, {}
            for d in DIFS:
                nt = make_chart(A, bpm, off, d, seed + DIFS.index(d) * 7 + K * 1000, K)
                out[d] = nt; effs[d] = level(nt, A['dur'], d)
            lv, prev = {}, 0
            rng_ = {'e': (1, 7), 'n': (4, 11), 'h': (8, 16), 'x': (12, 20)}
            for d in DIFS:
                v = int(round(.4 + effs[d] * 2.0)) + {4: 0, 6: 1, 8: 2}[K]
                v = max(rng_[d][0], min(rng_[d][1], v))
                v = max(v, prev + 1) if d != 'e' else v
                lv[d] = min(20, v); prev = lv[d]
            outs[K], lvs[K] = out, lv
            cnts[K] = {d: len(out[d]) + sum(1 for n in out[d] if len(n) > 2) for d in DIFS}
        out, lv = outs[4], lvs[4]
        s['bpm'] = int(round(bpm)); s['lv'] = lv; s['cnt'] = cnts[4]
        s['lvk'] = {'6': lvs[6], '8': lvs[8]}; s['cntk'] = {'6': cnts[6], '8': cnts[8]}
        json.dump({'id': s['id'], 'bpm': round(bpm, 3), 'off': round(off * 1000), 'notes': out, 'k6': outs[6], 'k8': outs[8]},
                  open(os.path.join(ROOT, 'charts', s['id'] + '.json'), 'w'), separators=(',', ':'))
        print(s['id'], s['title'][:18].ljust(18), 'bpm %.1f off %dms' % (bpm, off * 1000),
              ' '.join('%s:%d(L%d,%.1f/s,H%d)' % (d, len(out[d]), lv[d], len(out[d]) / A['dur'], sum(1 for n in out[d] if len(n) > 2)) for d in DIFS))
    json.dump(sj, open(os.path.join(ROOT, 'songs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main()
