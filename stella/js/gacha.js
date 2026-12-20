/* STELLA 뽑기 로직 (화면과 분리 · node 로도 테스트 가능) */
(function (root) {
'use strict';
const ORDER = ['common', 'rare', 'epic', 'legend', 'mystic', 'divine', 'final'];
const rank = r => ORDER.indexOf(r);

function rand() {
  const c = root.crypto;
  if (c && c.getRandomValues) { const a = new Uint32Array(1); c.getRandomValues(a); return a[0] / 4294967296; }
  return Math.random();
}

/* rates 중 min 등급 이상만 남겨 그 비율대로 등급 하나 고르기 */
function rollRarity(rates, min, rng) {
  const list = ORDER.filter(r => rank(r) >= rank(min || 'common') && rates[r] > 0);
  let x = (rng || rand)() * list.reduce((a, r) => a + rates[r], 0);
  for (const r of list) { x -= rates[r]; if (x < 0) return r; }
  return list[list.length - 1];
}

/* 팩 1개. pity = 마지막 천장 등급 이상 이후로 연 팩 수.
   반환: { cards, pity, byPity } */
function openPack(pack, cards, pity, rng) {
  rng = rng || rand;
  const pool = {};
  for (const c of cards) if (c.set === pack.set) (pool[c.rarity] = pool[c.rarity] || []).push(c);
  const rar = [];
  for (let i = 0; i < pack.size; i++) rar.push(rollRarity(pack.rates, null, rng));
  // 레어 이상 1장 확정: 전부 일반이면 마지막 칸을 레어 이상에서 다시 뽑는다
  if (pack.guarantee && !rar.some(r => rank(r) >= rank(pack.guarantee))) rar[rar.length - 1] = rollRarity(pack.rates, pack.guarantee, rng);
  // 천장: 딱 천장 등급(레전드)만 지급. 그 위 등급은 순수 운
  let byPity = false;
  const P = pack.pity;
  if (P && !rar.some(r => rank(r) >= rank(P.rarity)) && (pity | 0) + 1 >= P.packs) { rar[rar.length - 1] = P.rarity; byPity = true; }
  const hit = P && rar.some(r => rank(r) >= rank(P.rarity));
  // 픽업: pack.boost = { signs: [...], mult } 이면 그 별자리 카드가 같은 등급 안에서 mult배로 잘 나옴
  const B = pack.boost, pick = l => {
    if (!B || !B.signs || !(B.mult > 1)) return l[Math.floor(rng() * l.length)];
    const w = l.map(c => B.signs.indexOf(c.sign) >= 0 ? B.mult : 1); let x = rng() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < l.length; i++) { x -= w[i]; if (x < 0) return l[i]; } return l[l.length - 1];
  };
  const out = rar.map(r => pick(pool[r]));
  out.sort((a, b) => rank(a.rarity) - rank(b.rarity)); // 좋은 카드가 뒤에 오게
  return { cards: out, pity: hit ? 0 : (pity | 0) + 1, byPity };
}

const api = { ORDER, rank, rollRarity, openPack };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Gacha = api;
})(typeof window !== 'undefined' ? window : globalThis);
