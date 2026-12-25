// 걸어 들어가는 가게: 어느 건물 어느 칸에 어떤 가게가 있는지. 화면과 무관하다
// 가게 안 좌표: X는 폭(가운데 0), Z는 안쪽 깊이(문이 0). so: 부딪힘 [x0,z0,x1,z1,높이], act: [X, Z, 이름, 하는 일]
export const D = 7.4;
const W2 = w => w / 2;
export const SHOPS = {
  conv: { n: ['새벽편의점', '24시 달빛마트'], c: '#1f8a5a', so: w => [[-1.25, 2.3, -.55, 5.3, 1.5], [.45, 3.2, 1.15, 5.3, 1.5], [W2(w) - 1.15, .7, W2(w) - .55, 2.7, 1.1], [-W2(w), 1.6, -W2(w) + .55, 6.4, 2.2]], act: w => [[W2(w) - 1.6, 1.7, '삼각김밥 사기', 'kimbap', 1200], [-W2(w) + 1.0, 4, '에너지 음료 사기', 'drink', 1500]], sp: w => [[W2(w) - .3, 1.7, -1.57, 5], [-W2(w) + 1.1, 5.6, -1.57, 5]] },
  food: { n: ['순자네 분식', '골목 떡볶이'], c: '#d8432a', so: w => [[-W2(w) + .2, 5.0, W2(w) - 1.3, 5.6, 1.1], [-W2(w) + .5, 1.5, -W2(w) + 1.5, 2.5, .75], [-W2(w) + .5, 3.3, -W2(w) + 1.5, 4.3, .75], [W2(w) - 1.5, 2.3, W2(w) - .5, 3.3, .75]], act: () => [[0, 4.4, '떡볶이 먹기', 'tteok', 3500], [1.0, 4.5, '붕어빵 사기', 'bung', 1000]], sp: w => [[-.2, 6.3, Math.PI, 5], [-W2(w) + 1.9, 2, -1.57, 3], [W2(w) - 1.9, 2.8, 1.57, 3]] },
  cafe: { n: ['달 커피', '새벽 두 시'], c: '#4a3324', so: w => [[-W2(w) + 1.2, 4.7, W2(w) - .2, 5.3, 1.1], [-W2(w) + .4, 1.4, -W2(w) + 1.2, 2.2, .75], [W2(w) - 1.3, 1.6, W2(w) - .5, 2.4, .75]], act: () => [[.4, 4.2, '커피 마시기', 'coffee', 4500]], sp: w => [[.5, 6.0, Math.PI, 5], [W2(w) - 1.6, 2, 1.57, 3], [-.6, 3.7, 0, 5]] },
  cloth: { n: ['옷장수', '밤거리 옷장'], c: '#2f3f6e', so: w => [[-W2(w), 1.4, -W2(w) + .6, 5.8, 1.7], [W2(w) - .6, 1.4, W2(w), 5.0, 1.7], [-.7, 2.6, .7, 3.6, .9]], act: () => [[.2, 4.6, '옷 갈아입기', 'wear', 0]], sp: w => [[W2(w) - 1.2, 6, -2.4, 5], [-W2(w) + 1.2, 3, -1.57, 1]] },
  smith: { n: ['칼 가는 집', '망치와 숫돌'], c: '#7a2f1c', so: w => [[-W2(w), 4.8, -W2(w) + 1.6, 6.6, 1.6], [-.4, 3.8, .5, 4.4, .8], [W2(w) - .5, 1.2, W2(w), 6.2, 2.2]], act: w => [[W2(w) - 1.2, 3.4, '칼 고르기', 'blade', 0], [.1, 3.3, '칼 갈기', 'hone', 5000]], sp: () => [[-.1, 5.0, Math.PI, 5]] },
  pc: { n: ['번개 PC방', '오량 PC'], c: '#2a5fd0', so: w => [1.6, 3.3, 5.0].flatMap(z => [[-W2(w) + .2, z, -.75, z + .7, 1.1], [.75, z, W2(w) - .2, z + .7, 1.1]]), act: w => [[-.45, 2.6, '한 판 하기', 'pc', 1500], [.45, 6.4, '라면 먹기', 'ramen', 4000]], sp: w => [2.6, 4.3, 6.0].flatMap(z => [[-W2(w) + .9, z, Math.PI, 3], [W2(w) - .9, z, Math.PI, 3]]) },
  kara: { n: ['별밤 노래방', '고음주의보'], c: '#8a2fb0', so: w => [[-W2(w), 1.4, -W2(w) + .9, 5.6, .8], [W2(w) - .9, 1.4, W2(w), 5.6, .8], [-.5, 2.6, .5, 4.0, .5]], act: () => [[0, 5.2, '한 곡 부르기', 'sing', 1000]], sp: w => [[-W2(w) + 1.0, 2.4, 1.57, 3], [-W2(w) + 1.0, 4.2, 1.57, 3], [W2(w) - 1.0, 3, -1.57, 3]] },
  game: { n: ['달나라 오락실', '동전 두 개'], c: '#c8307a', so: w => [[-W2(w), 1.2, -W2(w) + 1.0, 5.6, 1.9], [W2(w) - .9, 3.0, W2(w), 6.4, 1.8], [-.7, 6.0, .7, 7.0, 2.1]], act: w => [[-W2(w) + 1.4, 3.2, '인형 뽑기', 'claw', 1000], [0, 5.5, '펀치 기계', 'punch', 1000]], sp: w => [[W2(w) - 1.3, 4, 1.57, 5], [-W2(w) + 1.4, 1.8, -1.57, 5]] },
  phar: { n: ['심야약국', '하늘약국'], c: '#2e9e4f', so: w => [[-W2(w) + .2, 4.4, W2(w) - 1.2, 5.0, 1.1], [-W2(w), 1.2, -W2(w) + .45, 4.2, 2.1], [W2(w) - .45, 1.2, W2(w), 4.2, 2.1]], act: () => [[0, 3.9, '구급상자 사기', 'aid', 3000]], sp: () => [[0, 5.7, Math.PI, 5], [.9, 3.6, 0, 5]] },
  book: { n: ['오량서점', '헌책과 고양이'], c: '#6b4a2a', so: w => [[-W2(w), .9, -W2(w) + .45, 6.8, 2.4], [W2(w) - .45, .9, W2(w), 6.8, 2.4], [-.8, 2.4, .8, 3.4, .8], [-1.4, 5.4, 1.4, 5.85, 2.2]], act: () => [[0, 4.3, '도시 이야기 읽기', 'read', 0]], sp: w => [[-W2(w) + 1.0, 3.6, -1.57, 5], [.8, 4.2, Math.PI, 5]] }
};
const KEY = Object.keys(SHOPS);
// 안쪽을 보는 각도. s: 0 x-면, 1 x+면, 2 z-면, 3 z+면
export const RY = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
export function unitOf(o, bx, bz, P, rng) {
  const r = rng(o.seed * 1e6 | 0, 77), W = o.x1 - o.x0, L = o.z1 - o.z0; if (r() > .62 || W < 9.5 || L < 9.5) return null;
  const X = bx * P, Z = bz * P, fs = [o.x0 - X < 12.6, X + P - o.x1 < 12.6, o.z0 - Z < 12.6, Z + P - o.z1 < 12.6].map((v, i) => v ? i : -1).filter(v => v >= 0); if (!fs.length) return null;
  const s = fs[r() * fs.length | 0], len = s < 2 ? L : W, dep = s < 2 ? W : L; if (dep < D + 1) return null; const n = Math.max(1, Math.floor(len / 5.6 + .5)), w = len / n; if (w < 4.7) return null; const i = r() * n | 0, low = o.style > 3.5 && o.style < 5.5, H = low ? 2.8 : 3.55, c = (i + .5) * w, k = KEY[r() * KEY.length | 0], S = SHOPS[k];
  const cx = s === 0 ? o.x0 : s === 1 ? o.x1 : o.x0 + c, cz = s === 2 ? o.z0 : s === 3 ? o.z1 : o.z0 + c, ry = RY[s], sn = Math.sin(ry), cs = Math.cos(ry), at = (x, z) => [cx + x * cs + z * sn, cz - x * sn + z * cs];
  const box = (x0, z0, x1, z1, y0, y1) => { const a = at(x0, z0), b = at(x1, z1); return { ...o, x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), y0, y1, sub: null, land: 0 }; }, iw = w - .5, h = iw / 2, big = 200;
  const clip = q => { q.x0 = Math.max(q.x0, o.x0); q.x1 = Math.min(q.x1, o.x1); q.z0 = Math.max(q.z0, o.z0); q.z1 = Math.min(q.z1, o.z1); return q; };
  const sub = [{ ...o, y0: H, sub: null }, clip(box(-big, D, big, big, 0, H)), clip(box(-big, 0, -h, D, 0, H)), clip(box(h, 0, big, D, 0, H)), box(-h, 0, -.85, .16, 0, H), box(.85, 0, h, .16, 0, H), box(-.85, 0, .85, .16, 2.45, H), ...S.so(iw).map(q => box(q[0], q[1], q[2], q[3], 0, q[4]))].filter(q => q.x1 > q.x0 && q.z1 > q.z0);
  return { k, s, ry, x: cx, z: cz, w: iw, fw: w, H, low, name: S.n[r() * S.n.length | 0], c: S.c, sub, id: `${bx},${bz},${o.seed.toFixed(5)}`, at, acts: S.act(iw).map(a => { const p = at(a[0], a[1]); return { x: p[0], z: p[1], t: a[2], k: a[3], won: a[4] }; }), spots: S.sp(iw).map(q => { const p = at(q[0], q[1]); return { x: p[0], z: p[1], y: 0, ry: q[2] + ry, pose: q[3] === 3 ? 3 : 5, keep: 1, shop: 1 }; }) };
}
