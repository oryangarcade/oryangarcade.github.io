// 오량 하이롤러 — 족보 · 조커 · 소모품 · 보스 데이터
export const SUITS = ['♠', '♥', '♦', '♣'];
export const SUITN = ['스페이드', '하트', '다이아', '클로버'];
export const RN = r => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] || String(r);
export const baseChip = c => (c.r === 14 ? 11 : c.r >= 11 ? 10 : c.r);
export const isFace = c => c.r >= 11 && c.r <= 13;

// 족보: 기본 칩/배율, 레벨업 증가량
export const HANDS = {
  high: { n: '하이카드', c: 5, m: 1, uc: 10, um: 1 },
  pair: { n: '원페어', c: 10, m: 2, uc: 15, um: 1 },
  two: { n: '투페어', c: 20, m: 2, uc: 20, um: 1 },
  three: { n: '트리플', c: 30, m: 3, uc: 20, um: 2 },
  straight: { n: '스트레이트', c: 30, m: 4, uc: 30, um: 3 },
  flush: { n: '플러시', c: 35, m: 4, uc: 15, um: 2 },
  full: { n: '풀하우스', c: 40, m: 4, uc: 25, um: 2 },
  four: { n: '포카드', c: 60, m: 7, uc: 30, um: 3 },
  sflush: { n: '스트레이트 플러시', c: 100, m: 8, uc: 40, um: 4 },
};
export const HAND_ORDER = ['sflush', 'four', 'full', 'flush', 'straight', 'three', 'two', 'pair', 'high'];

// 족보 판정 → { type, scoring(득점 카드), has(포함 족보) }
export function evaluate(cards) {
  const n = cards.length; if (!n) return null;
  const by = new Map(); for (const c of cards) { if (!by.has(c.r)) by.set(c.r, []); by.get(c.r).push(c); }
  const groups = [...by.values()].sort((a, b) => b.length - a.length || b[0].r - a[0].r);
  const flush = n === 5 && cards.every(c => c.s === cards[0].s);
  let straight = false;
  if (n === 5 && by.size === 5) { const rs = [...by.keys()].sort((a, b) => a - b); straight = rs[4] - rs[0] === 4 || rs.join() === '2,3,4,5,14'; }
  const g0 = groups[0].length, g1 = groups[1] ? groups[1].length : 0;
  const has = { pair: g0 >= 2, two: g0 >= 2 && g1 >= 2 || g0 >= 4, three: g0 >= 3, straight, flush, four: g0 >= 4, full: g0 >= 3 && g1 >= 2 };
  let type, scoring;
  if (straight && flush) { type = 'sflush'; scoring = cards; }
  else if (g0 === 4) { type = 'four'; scoring = groups[0]; }
  else if (g0 === 3 && g1 === 2) { type = 'full'; scoring = cards; }
  else if (flush) { type = 'flush'; scoring = cards; }
  else if (straight) { type = 'straight'; scoring = cards; }
  else if (g0 === 3) { type = 'three'; scoring = groups[0]; }
  else if (g0 === 2 && g1 === 2) { type = 'two'; scoring = [...groups[0], ...groups[1]]; }
  else if (g0 === 2) { type = 'pair'; scoring = groups[0]; }
  else { type = 'high'; scoring = [groups[0][0]]; }
  // 화면에 놓인 순서 유지
  scoring = cards.filter(c => scoring.includes(c));
  return { type, scoring, has };
}

// ───────── 조커 ─────────
// card(x,c,j): 득점 카드마다 · held(x,c,j): 손에 남은 카드마다 · hand(x,j): 핸드마다 · play(x,j): 핸드 시작 · end(st,j): 라운드 끝 · retrig(x,c,i,j)
// 반환 {c:칩, m:+배율, x:×배율, $:돈, t:표시글}
const odd = c => c.r === 14 || (c.r <= 9 && c.r % 2 === 1), even = c => c.r <= 10 && c.r % 2 === 0;
export const JOKERS = [
  { id: 'pen', n: '빨간 펜', d: '<m>+4</m> 배율', cost: 2, rar: 0, ic: 'pen', hand: () => ({ m: 4 }) },
  { id: 'love', n: '러브레터', d: '<s1>♥</s1> 카드가 득점할 때마다 <m>+3</m> 배율', cost: 5, rar: 0, ic: 's1', card: (x, c) => c.s === 1 ? { m: 3 } : null },
  { id: 'cash', n: '용돈봉투', d: '<s2>♦</s2> 카드가 득점할 때마다 <m>+3</m> 배율', cost: 5, rar: 0, ic: 's2', card: (x, c) => c.s === 2 ? { m: 3 } : null },
  { id: 'shovel', n: '야전삽', d: '<s0>♠</s0> 카드가 득점할 때마다 <m>+3</m> 배율', cost: 5, rar: 0, ic: 's0', card: (x, c) => c.s === 0 ? { m: 3 } : null },
  { id: 'clover', n: '네잎클로버', d: '<s3>♣</s3> 카드가 득점할 때마다 <m>+3</m> 배율', cost: 5, rar: 0, ic: 's3', card: (x, c) => c.s === 3 ? { m: 3 } : null },
  { id: 'twin', n: '쌍둥이', d: '<b>원페어</b>가 들어 있으면 <m>+8</m> 배율', cost: 4, rar: 0, ic: 'twin', hand: x => x.has.pair ? { m: 8 } : null },
  { id: 'pairc', n: '짝꿍', d: '<b>원페어</b>가 들어 있으면 <c>+50</c> 칩', cost: 4, rar: 0, ic: 'twin2', hand: x => x.has.pair ? { c: 50 } : null },
  { id: 'trio', n: '삼총사', d: '<b>트리플</b>이 들어 있으면 <x>×3</x> 배율', cost: 7, rar: 1, ic: 'trio', hand: x => x.has.three ? { x: 3 } : null },
  { id: 'twox', n: '두 갈래 길', d: '<b>투페어</b>가 들어 있으면 <x>×2</x> 배율', cost: 6, rar: 1, ic: 'fork', hand: x => x.has.two ? { x: 2 } : null },
  { id: 'stair', n: '계단', d: '<b>스트레이트</b>가 들어 있으면 <m>+12</m> 배율', cost: 4, rar: 0, ic: 'stair', hand: x => x.has.straight ? { m: 12 } : null },
  { id: 'paint', n: '물감통', d: '<b>플러시</b>가 들어 있으면 <m>+10</m> 배율', cost: 4, rar: 0, ic: 'paint', hand: x => x.has.flush ? { m: 10 } : null },
  { id: 'calc', n: '계산기', d: '짝수 카드(10·8·6·4·2)가 득점할 때마다 <m>+4</m> 배율', cost: 4, rar: 0, ic: 'calc', card: (x, c) => even(c) ? { m: 4 } : null },
  { id: 'dice', n: '홀수 주사위', d: '홀수 카드(A·9·7·5·3)가 득점할 때마다 <c>+31</c> 칩', cost: 4, rar: 0, ic: 'dice', card: (x, c) => odd(c) ? { c: 31 } : null },
  { id: 'crown', n: '왕관', d: 'J·Q·K가 득점할 때마다 <c>+30</c> 칩', cost: 5, rar: 0, ic: 'crown', card: (x, c) => isFace(c) ? { c: 30 } : null },
  { id: 'ring', n: '에이스 반지', d: 'A가 득점할 때마다 <c>+20</c> 칩, <m>+4</m> 배율', cost: 5, rar: 0, ic: 'ring', card: (x, c) => c.r === 14 ? { c: 20, m: 4 } : null },
  { id: 'mini', n: '미니멀리스트', d: '낸 카드가 3장 이하면 <x>×3</x> 배율', cost: 6, rar: 1, ic: 'mini', hand: x => x.cards.length <= 3 ? { x: 3 } : null },
  { id: 'last', n: '막판 뒤집기', d: '라운드 마지막 핸드에서 <x>×3</x> 배율', cost: 6, rar: 1, ic: 'clock', hand: x => x.st.hands === 0 ? { x: 3 } : null },
  { id: 'piggy', n: '돼지 저금통', d: '가진 돈 <y>$5</y>마다 <m>+2</m> 배율', cost: 5, rar: 0, ic: 'pig', hand: x => { const v = 2 * Math.floor(x.st.money / 5); return v ? { m: v } : null; } },
  { id: 'banner', n: '응원 깃발', d: '남은 버리기 1회마다 <c>+30</c> 칩', cost: 5, rar: 0, ic: 'flag', hand: x => x.st.discards ? { c: 30 * x.st.discards } : null },
  { id: 'sprout', n: '새싹', d: '핸드를 낼 때마다 영구히 <m>+1</m> 배율 (지금 <m>+{v}</m>)', cost: 6, rar: 1, ic: 'sprout', v0: 0, play: (x, j) => { j.v++; return { t: '자람!' }; }, hand: (x, j) => j.v ? { m: j.v } : null },
  { id: 'snow', n: '눈덩이', d: '<b>트리플</b> 이상을 낼 때마다 영구히 <x>×0.3</x> 증가 (지금 <x>×{v}</x>)', cost: 8, rar: 2, ic: 'snow', v0: 1, play: (x, j) => { if (x.has.three) { j.v = Math.round((j.v + 0.3) * 10) / 10; return { t: '커짐!' }; } return null; }, hand: (x, j) => j.v > 1 ? { x: j.v } : null },
  { id: 'copy', n: '복사기', d: '바로 <b>오른쪽 조커</b>의 효과를 똑같이 한 번 더', cost: 9, rar: 2, ic: 'copy' },
  { id: 'echo', n: '메아리', d: '<b>첫 번째</b> 득점 카드가 <b>2번 더</b> 발동', cost: 7, rar: 1, ic: 'echo', retrig: (x, c, i) => i === 0 ? 2 : 0 },
  { id: 'encore', n: '앙코르', d: 'J·Q·K 득점 카드가 <b>1번 더</b> 발동', cost: 6, rar: 1, ic: 'mic', retrig: (x, c) => isFace(c) ? 1 : 0 },
  { id: 'bomb', n: '폭죽', d: '<x>×2</x> 배율. 라운드가 끝날 때 1/4 확률로 <b>터져서 사라짐</b>', cost: 5, rar: 1, ic: 'bomb', hand: () => ({ x: 2 }), end: () => Math.random() < 0.25 ? { boom: 1 } : null },
  { id: 'coin', n: '행운의 동전', d: '1/3 확률로 <m>+20</m> 배율', cost: 4, rar: 0, ic: 'coin', hand: () => Math.random() < 1 / 3 ? { m: 20 } : { t: '꽝' } },
  { id: 'rainbow', n: '무지개', d: '낸 카드에 4가지 무늬가 다 있으면 <x>×3</x> 배율', cost: 6, rar: 1, ic: 'rainbow', hand: x => new Set(x.cards.map(c => c.s)).size === 4 ? { x: 3 } : null },
  { id: 'scholar', n: '장학금', d: '라운드가 끝날 때 <y>$4</y>', cost: 6, rar: 0, ic: 'cap', end: () => ({ $: 4 }) },
  { id: 'hiker', n: '등산화', d: '득점한 카드가 영구히 <c>+5</c> 칩씩 강해짐', cost: 6, rar: 1, ic: 'boot', card: (x, c) => { c.bonus = (c.bonus || 0) + 5; return { t: '+5 강화' }; } },
  { id: 'bj', n: '블랙잭', d: '득점 카드 숫자 합이 딱 <b>21</b>이면 <x>×4</x> 배율 (A=11, 그림=10)', cost: 6, rar: 1, ic: 'bj', hand: x => x.scoring.reduce((s, c) => s + baseChip(c), 0) === 21 ? { x: 4 } : null },
  { id: 'king', n: '철벽 수비', d: '손에 남은 <b>K</b> 1장마다 <x>×1.5</x> 배율', cost: 8, rar: 2, ic: 'shield', held: (x, c) => c.r === 13 ? { x: 1.5 } : null },
  { id: 'queen', n: '여왕의 응원', d: '손에 남은 <b>Q</b> 1장마다 <m>+13</m> 배율', cost: 6, rar: 1, ic: 'q', held: (x, c) => c.r === 12 ? { m: 13 } : null },
  { id: 'collect', n: '수집가', d: '가진 조커 1개마다 <m>+3</m> 배율', cost: 5, rar: 0, ic: 'box', hand: x => ({ m: 3 * x.st.jokers.length }) },
  { id: 'glasses', n: '돋보기', d: '득점 카드가 <b>1장</b>뿐이면 그 카드가 <b>3번 더</b> 발동', cost: 7, rar: 2, ic: 'lens', retrig: (x) => x.scoring.length === 1 ? 3 : 0 },
  { id: 'vip', n: 'VIP 카드', d: '<x>×1.5</x> 배율, 핸드마다 <y>$1</y>', cost: 8, rar: 2, ic: 'vip', hand: () => ({ x: 1.5, $: 1 }) },
];
export const JK = Object.fromEntries(JOKERS.map(j => [j.id, j]));
export const EDITIONS = { foil: { n: '반짝이', d: '<c>+50</c> 칩', p: 0.07, eff: { c: 50 }, add: 2 }, holo: { n: '홀로그램', d: '<m>+10</m> 배율', p: 0.045, eff: { m: 10 }, add: 3 }, poly: { n: '프리즘', d: '<x>×1.5</x> 배율', p: 0.02, eff: { x: 1.5 }, add: 5 } };

// ───────── 소모품 ─────────
// note: 족보 레벨업 · tool: 고른 카드 강화(최대 sel장)
export const CONS = [
  ...Object.entries(HANDS).map(([k, h]) => ({ id: 'n_' + k, kind: 'note', hand: k, n: `${h.n} 노트`, d: `<b>${h.n}</b> 레벨 +1<br><c>+${h.uc}</c> 칩, <m>+${h.um}</m> 배율`, cost: 3 })),
  { id: 't_bonus', kind: 'tool', n: '형광펜', d: '고른 카드 최대 <b>2장</b>을 <c>보너스</c> 카드로 (득점 시 <c>+30</c> 칩)', sel: 2, en: 'bonus', cost: 3 },
  { id: 't_mult', kind: 'tool', n: '빨간 도장', d: '고른 카드 최대 <b>2장</b>을 <m>배율</m> 카드로 (득점 시 <m>+4</m> 배율)', sel: 2, en: 'mult', cost: 3 },
  { id: 't_glass', kind: 'tool', n: '유리 코팅', d: '고른 카드 <b>1장</b>을 <x>유리</x> 카드로 (득점 시 <x>×2</x> 배율, 1/4 확률로 깨짐)', sel: 1, en: 'glass', cost: 3 },
  { id: 't_gold', kind: 'tool', n: '금박', d: '고른 카드 <b>1장</b>을 <y>황금</y> 카드로 (라운드 끝에 손에 있으면 <y>$3</y>)', sel: 1, en: 'gold', cost: 3 },
  { id: 't_steel', kind: 'tool', n: '강철판', d: '고른 카드 <b>1장</b>을 <b>강철</b> 카드로 (손에 남아 있으면 <x>×1.5</x> 배율)', sel: 1, en: 'steel', cost: 3 },
  { id: 't_up', kind: 'tool', n: '숫자 올리기', d: '고른 카드 최대 <b>2장</b>의 숫자 <b>+1</b>', sel: 2, up: 1, cost: 3 },
  { id: 't_del', kind: 'tool', n: '파쇄기', d: '고른 카드 최대 <b>2장</b>을 덱에서 <b>영구 삭제</b>', sel: 2, del: 1, cost: 3 },
  ...[0, 1, 2, 3].map(s => ({ id: 't_s' + s, kind: 'tool', n: `${SUITN[s]} 스프레이`, d: `고른 카드 최대 <b>3장</b>을 <s${s}>${SUITS[s]}</s${s}> 무늬로`, sel: 3, suit: s, cost: 3 })),
];
export const CK = Object.fromEntries(CONS.map(c => [c.id, c]));
export const ENH = { bonus: '보너스 · 득점 시 +30 칩', mult: '배율 · 득점 시 +4 배율', glass: '유리 · 득점 시 ×2 배율, 1/4 확률로 깨짐', gold: '황금 · 라운드 끝에 손에 있으면 $3', steel: '강철 · 손에 남아 있으면 ×1.5 배율' };

// ───────── 보스 블라인드 ─────────
export const BOSSES = [
  { id: 'wall', n: '거대한 벽', d: '목표 점수가 <b>2배</b>', col: 0x6a5acd, mul: 4 },
  { id: 'heart', n: '실연', d: '<s1>♥</s1> 카드는 점수가 안 남', col: 0xe0354b, debuff: 1 },
  { id: 'dia', n: '파산', d: '<s2>♦</s2> 카드는 점수가 안 남', col: 0xf08a24, debuff: 2 },
  { id: 'spade', n: '무덤', d: '<s0>♠</s0> 카드는 점수가 안 남', col: 0x4a5a7a, debuff: 0 },
  { id: 'club', n: '잡초', d: '<s3>♣</s3> 카드는 점수가 안 남', col: 0x2f9e5a, debuff: 3 },
  { id: 'wrist', n: '손목 부상', d: '손에 드는 카드 <b>-1장</b>', col: 0xb35c9e, hsize: -1 },
  { id: 'eye', n: '감시', d: '버리기 <b>0회</b>', col: 0x3a8fd6, nodisc: 1 },
  { id: 'mask', n: '가면 무도회', d: 'J·Q·K가 <b>뒷면</b>으로 들어옴', col: 0x8e44ad, facedown: 1 },
  { id: 'needle', n: '바늘', d: '핸드 <b>1번</b>뿐 (대신 목표 점수 절반)', col: 0x16a085, onehand: 1, mul: 1 },
  { id: 'tax', n: '세금', d: '핸드를 낼 때마다 <y>$1</y> 잃음', col: 0xc0a020, tax: 1 },
];
export const ANTE_BASE = [300, 800, 2000, 5000, 11000, 20000, 35000, 50000];
export const anteBase = a => a <= 8 ? ANTE_BASE[a - 1] : Math.floor(50000 * Math.pow(1.9, a - 8));

// ───────── 아이콘 (조커 그림, 직접 그린 SVG) ─────────
const S = (body, bg = '') => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${bg}${body}</svg>`;
const suit = (s, col) => S(`<text x="32" y="45" text-anchor="middle" font-size="40" fill="${col}" stroke="none" font-family="serif">${SUITS[s]}</text>`);
export const ICON = {
  pen: S('<path d="M14 50l6-16 24-24 10 10-24 24z" fill="#e0354b" stroke="#2a1630"/><path d="M14 50l6-16 10 10z" fill="#ffe2a8" stroke="#2a1630"/><path d="M38 16l10 10" stroke="#2a1630"/>'),
  s0: suit(0, '#2a3550'), s1: suit(1, '#e0354b'), s2: suit(2, '#f08a24'), s3: suit(3, '#2f9e5a'),
  twin: S('<circle cx="22" cy="28" r="10" fill="#ffd166"/><circle cx="42" cy="28" r="10" fill="#ffd166"/><path d="M14 52c2-8 14-8 16 0M34 52c2-8 14-8 16 0"/>'),
  twin2: S('<rect x="10" y="14" width="22" height="32" rx="4" fill="#fff" /><rect x="32" y="18" width="22" height="32" rx="4" fill="#9fd3ff"/>'),
  trio: S('<path d="M12 50l8-30M32 50V14M52 50l-8-30"/><circle cx="20" cy="18" r="4" fill="#ffd166"/><circle cx="32" cy="12" r="4" fill="#ffd166"/><circle cx="44" cy="18" r="4" fill="#ffd166"/>'),
  fork: S('<path d="M32 54V32L16 14M32 32l16-18"/><path d="M10 18l6-4 2 7M54 18l-6-4-2 7"/>'),
  stair: S('<path d="M10 52h12V40h12V28h12V16h8" fill="none"/><path d="M10 52h44V16" stroke-opacity=".3"/>'),
  paint: S('<path d="M18 22h28l-4 30H22z" fill="#5ab0ff"/><path d="M18 22c0-6 28-6 28 0" /><path d="M26 22v-6c0-4 12-4 12 0v6" /><path d="M30 34c0 4 4 4 4 8" stroke="#fff"/>'),
  calc: S('<rect x="14" y="8" width="36" height="48" rx="5" fill="#3d4a66"/><rect x="20" y="14" width="24" height="10" rx="2" fill="#a8f0c0"/><g fill="#fff" stroke="none"><circle cx="24" cy="34" r="3"/><circle cx="32" cy="34" r="3"/><circle cx="40" cy="34" r="3"/><circle cx="24" cy="44" r="3"/><circle cx="32" cy="44" r="3"/><circle cx="40" cy="44" r="3"/></g>'),
  dice: S('<rect x="12" y="12" width="40" height="40" rx="8" fill="#fff"/><g fill="#e0354b" stroke="none"><circle cx="22" cy="22" r="4"/><circle cx="32" cy="32" r="4"/><circle cx="42" cy="42" r="4"/></g>'),
  crown: S('<path d="M10 46l4-26 12 12 6-18 6 18 12-12 4 26z" fill="#ffd166"/><path d="M10 52h44"/>'),
  ring: S('<circle cx="32" cy="38" r="16" fill="none"/><path d="M24 16l8-8 8 8-8 8z" fill="#7fe3ff"/>'),
  mini: S('<rect x="22" y="22" width="20" height="20" rx="3"/><circle cx="32" cy="32" r="2" fill="currentColor"/>'),
  clock: S('<circle cx="32" cy="34" r="20" fill="#fff"/><path d="M32 22v12l8 6"/><path d="M24 8h16"/>'),
  pig: S('<ellipse cx="32" cy="36" rx="20" ry="15" fill="#ffb3c1"/><path d="M26 22v-4h12v4" /><circle cx="40" cy="32" r="2" fill="currentColor"/><ellipse cx="50" cy="38" rx="4" ry="5" fill="#ff8fa3"/><path d="M20 50v6M40 50v6"/>'),
  flag: S('<path d="M16 56V8"/><path d="M16 10h30l-6 10 6 10H16" fill="#e0354b"/>'),
  sprout: S('<path d="M32 56V30"/><path d="M32 34c-14 0-18-10-18-18 10 0 18 6 18 18z" fill="#6ad38a"/><path d="M32 30c0-10 8-16 18-16 0 10-6 16-18 16z" fill="#a8f0a0"/><path d="M18 56h28"/>'),
  snow: S('<circle cx="32" cy="38" r="17" fill="#eef6ff"/><circle cx="32" cy="16" r="9" fill="#eef6ff"/><circle cx="29" cy="15" r="1.5" fill="currentColor"/><circle cx="35" cy="15" r="1.5" fill="currentColor"/>'),
  copy: S('<rect x="10" y="14" width="28" height="36" rx="4" fill="#fff"/><rect x="26" y="8" width="28" height="36" rx="4" fill="#ffd166"/><path d="M32 20h16M32 28h16M32 36h10"/>'),
  echo: S('<path d="M20 22a14 14 0 0 1 0 20M28 16a22 22 0 0 1 0 32M36 10a30 30 0 0 1 0 44"/><circle cx="12" cy="32" r="4" fill="currentColor"/>'),
  mic: S('<rect x="24" y="8" width="16" height="28" rx="8" fill="#c9a2ff"/><path d="M16 30c0 10 8 16 16 16s16-6 16-16M32 46v10M22 56h20"/>'),
  bomb: S('<circle cx="28" cy="38" r="16" fill="#2a1630"/><path d="M38 24l8-8"/><path d="M48 10l2-4M52 14l4-2M50 18l4 2" stroke="#ffd166"/>'),
  coin: S('<circle cx="32" cy="32" r="20" fill="#ffd166"/><circle cx="32" cy="32" r="13"/><path d="M32 24v16"/>'),
  rainbow: S('<path d="M8 46a24 24 0 0 1 48 0" stroke="#e0354b"/><path d="M15 46a17 17 0 0 1 34 0" stroke="#ffd166"/><path d="M22 46a10 10 0 0 1 20 0" stroke="#2f9e5a"/><path d="M28 46a4 4 0 0 1 8 0" stroke="#5ab0ff"/>'),
  cap: S('<path d="M6 26l26-12 26 12-26 12z" fill="#2a1630"/><path d="M18 32v12c8 6 20 6 28 0V32"/><path d="M54 28v14"/>'),
  boot: S('<path d="M18 8h16v26l14 8c4 2 6 6 6 10H14V8z" fill="#b5713a"/><path d="M14 52h40"/><path d="M20 20h10M20 28h10"/>'),
  bj: S('<rect x="8" y="14" width="26" height="36" rx="4" fill="#fff" transform="rotate(-10 21 32)"/><rect x="28" y="14" width="26" height="36" rx="4" fill="#fff" transform="rotate(10 41 32)"/><text x="41" y="40" font-size="16" text-anchor="middle" fill="#2a1630" stroke="none" font-weight="900">21</text>'),
  shield: S('<path d="M32 6l20 8v16c0 14-10 22-20 28C22 52 12 44 12 30V14z" fill="#5ab0ff"/><path d="M24 24l4-6 4 6 4-6 4 6v8H24z" fill="#ffd166" stroke-width="2.5"/>'),
  q: S('<circle cx="32" cy="34" r="16" fill="#ffb3c1"/><path d="M20 22l4-12 8 8 8-8 4 12" fill="#ffd166"/><path d="M26 40c4 4 8 4 12 0"/>'),
  box: S('<path d="M8 24l24-12 24 12v24L32 60 8 48z" fill="#c9a2ff"/><path d="M8 24l24 12 24-12M32 36v24"/>'),
  lens: S('<circle cx="26" cy="26" r="16" fill="#cfefff"/><path d="M38 38l16 16" stroke-width="6"/>'),
  vip: S('<rect x="8" y="16" width="48" height="32" rx="6" fill="#2a1630"/><text x="32" y="38" font-size="15" text-anchor="middle" fill="#ffd166" stroke="none" font-weight="900">VIP</text>'),
  note: S('<rect x="14" y="8" width="36" height="48" rx="4" fill="#fffaf0"/><path d="M22 20h20M22 28h20M22 36h14"/><path d="M14 8v48" stroke="#e0354b"/>'),
  tool: S('<path d="M12 52l20-20" stroke-width="6"/><circle cx="40" cy="24" r="12" fill="#ffd166"/><path d="M36 20l8 8"/>'),
};
