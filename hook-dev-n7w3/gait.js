// 달리기 자세. 몸은 낮고 매끈하게 나아가고, 발이 그리는 길을 먼저 정한 뒤 다리 각도를 거꾸로 푼다. u=0은 왼발이 땅에 닿는 순간.
const TAU = 6.283185, mx = (a, b, m) => a + (b - a) * m, ss = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
// 공중에 뜬 발의 길 [시각 0~1, 앞뒤, 발목 높이, 발 기울기(+면 발끝이 아래)]. 첫 칸은 떼는 순간, 끝 칸은 닿는 순간
const S = [[0, -.41, .147, .90], [.20, -.530, .285, 1.28], [.42, -.30, .365, 1.18], [.64, .12, .310, .60], [.84, .39, .190, .10], [1, .30, .092, .0]];
const J = [[0, -.32, .138, .72], [.20, -.40, .215, .95], [.42, -.17, .235, .80], [.64, .12, .185, .34], [.84, .28, .135, -.02], [1, .24, .092, -.04]];
// 시각 간격이 고르지 않은 부드러운 곡선. 양 끝 속도(a0, a1)는 땅에 붙은 발의 속도와 이어 준다
function path(T, q, c, a0, a1) { let i = 0; while (i < T.length - 2 && q > T[i + 1][0]) i++; const m = k => k === 0 ? a0 : k === T.length - 1 ? a1 : (T[k + 1][c] - T[k - 1][c]) / (T[k + 1][0] - T[k - 1][0]), h = T[i + 1][0] - T[i][0], t = (q - T[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i][c] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * T[i + 1][c] + (t3 - t2) * h * m(i + 1); }
const BALL = .115, AN = .092;
function foot(T, u, st, out) { // 발목 위치와 발 기울기
  u = (u % 1 + 1) % 1; const xf = T[5][1], xb = T[0][1], f0 = T[5][3], f1 = T[0][3], bx = f => BALL * Math.cos(f) - AN * Math.sin(f), b0 = xf + bx(f0), b1 = xb + bx(f1);
  if (u < st) { const p = u / st, f = mx(f0, f1, Math.pow(Math.max(0, (p - .18) / .82), 1.7)); out[0] = mx(b0, b1, p) - bx(f); out[1] = AN * Math.cos(f) + BALL * Math.max(0, Math.sin(f)); out[2] = f; }
  else { const q = (u - st) / (1 - st), k = (1 - st) / st, sv = (b1 - b0) * k; out[0] = path(T, q, 1, sv * .34, sv * .40); out[1] = path(T, q, 2, .70, -.50); out[2] = path(T, q, 3, 2.1, -.2); }
  return out;
}
const a = [0, 0, 0], b = [0, 0, 0];
// r 0(조깅)~1(전력 질주), o 자세 15칸, x 덤 { a0,a1 발목, tilt 골반, roll 어깨, sway, drop 골반 높이, L 다리 길이 }
export function gait(u, r, o, x) {
  const st = mx(.38, .28, r), c1 = Math.cos((u - st * .5) * TAU), s1 = Math.sin((u - st * .5) * TAU), c2 = Math.cos((u - st * .5) * 2 * TAU), [A, B] = x.L, K = (A + B) / .8;
  const H = (mx(.834, .808, r) - c2 * mx(.009, .014, r)) * K, lean = mx(.10, .30, r), pel = lean * .25; // 몸은 한 걸음에 3~4cm만 오르내린다
  o[0] = lean + c2 * .010; o[1] = c1 * mx(.11, .20, r); o[2] = -mx(.05, .23, r) - c2 * .006; o[13] = .012;
  // 팔: 어깨에서 크게, 끊기지 않는 한 곡선으로. 앞으로 오면 접히고 뒤로 가면 풀린다
  const am = mx(.38, .62, r), bi = mx(-.04, -.06, r); for (const [i, s] of [[3, -1], [6, 1]]) { const w = s * (c1 * .985 + s1 * .17); o[i] = -(bi + am * w); o[i + 1] = mx(.13, .17, r) + .05 * Math.max(0, -w); o[i + 2] = mx(1.02, 1.26, r) + mx(.14, .26, r) * (s * (c1 * .93 + s1 * .36)); }
  for (let i = 0; i < 2; i++) {
    const v = u + i * .5; foot(J, v, st, a); foot(S, v, st, b); const X = mx(a[0], b[0], r) * K, Y = mx(a[1], b[1], r) * K, f = mx(a[2], b[2], r), dy = H - Y, D = Math.min(Math.hypot(X, dy), (A + B) * .9985);
    const kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - D * D) / (2 * A * B)))), th = Math.atan2(X, dy) + Math.acos(Math.max(-1, Math.min(1, (A * A + D * D - B * B) / (2 * A * D))));
    o[9 + i * 2] = th + pel; o[10 + i * 2] = kn; x['a' + i] = f + th - kn;
  }
  x.drop = H; x.tilt = s1 * 0 + c1 * mx(.018, .034, r); x.roll = -x.tilt * 1.5; x.sway = c1 * mx(.010, .013, r); return o;
}
export const stride = v => v / (1.62 + .46 * v); // 초당 주기 수
