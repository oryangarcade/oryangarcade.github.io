// 오량 스쿼드 아이콘 (이모지 대신 쓰는 자체 SVG)
const S = (p, vb = '0 0 24 24') => `<svg class="svi" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const F = (p, vb) => `<svg class="svw" viewBox="${vb}" fill="currentColor" aria-hidden="true">${p}</svg>`;

export const I = {
  // 요원 문장
  wind: S('<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>'),
  blaze: S('<path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-3.8 2.5-5 .3 1.6 1 2.6 2 3 0-3.5 0-6 .5-9z"/>'),
  guard: S('<path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z"/><path d="M12 7v10M8 11h8"/>'),
  shade: S('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/><circle cx="15" cy="8" r="1.2" fill="currentColor"/>'),
  bolt: S('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
  frost: S('<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9 4l3 2.5L15 4M9 20l3-2.5 3 2.5"/>'),
  raven: S('<path d="M2 13c4-1 6-4 9-8 1 3 0 6-1 8l5-2c2-.8 4-.5 7 1-3 .5-5 2-6 4-2 3-6 4-10 3 1-1 2-2 2-3-2 .5-4 .3-6-3z"/>'),
  nova: S('<path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>'),
  // 스킬
  hook: S('<path d="M12 2v10a4 4 0 1 1-8 0"/><path d="M4 12l-2-2M12 6h4"/>'),
  lane: S('<path d="M5 18l7-12 7 12"/><path d="M9 13h6M10.5 9.5h3"/>'),
  typhoon: S('<path d="M12 12m-2 0a2 2 0 1 0 4 0 4 4 0 1 0-8 0 6 6 0 1 0 12 0 8 8 0 1 0-16 0"/>'),
  flash: S('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2L19 19M5 19l2.8-2.8M16.2 7.8L19 5"/>'),
  boomer: S('<path d="M4 20L12 4l8 16-8-5z"/>'),
  fire: S('<path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-3.8 2.5-5 .3 1.6 1 2.6 2 3 0-3.5 0-6 .5-9z"/>'),
  shield: S('<path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z"/><path d="M8 12l3 3 5-6"/>'),
  pad: S('<path d="M6 13l6-6 6 6M6 19l6-6 6 6"/><path d="M3 22h18"/>'),
  grav: S('<circle cx="12" cy="13" r="8"/><path d="M12 2v7M9 6l3 3 3-3"/>'),
  smoke: S('<path d="M7 18a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 8.5 4.5 4.5 0 0 1 17.5 18z"/>'),
  warp: S('<path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10s-10 4-10 10M17 2c0 6-10 6-10 10s10 4 10 10"/>'),
  swap: S('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),
  mine: S('<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'),
  punch: S('<path d="M5 9h9l3 3-3 3H5z"/><path d="M17 12h5M19 8l2-2M19 16l2 2"/>'),
  gear: S('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  shard: S('<path d="M12 2l6 7-6 13-6-13z"/><path d="M6 9h12M12 2v20"/>'),
  slide: S('<path d="M3 17h15a3 3 0 0 0 3-3"/><path d="M6 13l3-6h6l2 6"/>'),
  coffin: S('<path d="M12 2l7 4v12l-7 4-7-4V6z"/><path d="M12 2v20M5 6l7 4 7-4"/>'),
  rewind: S('<path d="M11 6L4 12l7 6zM20 6l-7 6 7 6z"/>'),
  crow: S('<path d="M3 15c3-4 6-7 12-9-2 3-2 5-1 7l7-2c-3 4-8 7-14 6l-1 3z"/>'),
  blood: S('<path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z"/>'),
  tether: S('<path d="M9 15l6-6"/><path d="M11 6l1-1a4 4 0 0 1 6 6l-1 1M13 18l-1 1a4 4 0 0 1-6-6l1-1"/>'),
  stairs: S('<path d="M3 21h5v-5h5v-5h5V6h3"/>'),
  revive: S('<path d="M12 21V9M7 13l5-5 5 5"/><path d="M5 3h14"/>'),
  // 기타
  head: S('<circle cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="1.5" fill="currentColor"/><path d="M12 1v3M12 16v3M3 10h3M18 10h3"/>'),
  skull: S('<path d="M5 15a7 7 0 1 1 14 0v2h-3v3H8v-3H5z"/><circle cx="9.5" cy="12" r="1.4" fill="currentColor"/><circle cx="14.5" cy="12" r="1.4" fill="currentColor"/>'),
  trophy: S('<path d="M7 3h10v6a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>'),
  star: S('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  crown: S('<path d="M3 18l2-11 5 5 2-7 2 7 5-5 2 11z"/>'),
  bot: S('<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/>'),
  ping: S('<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
  bag: S('<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  gun: S('<path d="M3 8h18v4h-8l-1 3H9l1-3H7l-2 6H2l2-6H3z"/>'),
  set: S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.3 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1A2 2 0 1 1 7 4.3l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.7 7l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  pause: S('<path d="M8 5v14M16 5v14"/>'),
  board: S('<path d="M4 6h16M4 12h16M4 18h10"/>'),
  party: S('<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a6 6 0 0 1 4 6.5"/>'),
  stats: S('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  search: S('<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>'),
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
};

// 무기 실루엣 (킬로그·HUD용, 왼쪽이 개머리판 · 오른쪽이 총구)
export const WI = {
  pistol: F('<path d="M4 4h22l1 2v3H14l-1 2h-3l-1 6H3l2-8H4z"/><rect x="26" y="5" width="3" height="1.6"/>', '0 0 30 20'),
  smg: F('<path d="M2 6h6l2-2h20v2h6v2.5h-6V10H22l-1 2h-3l-1 6h-4l1-6h-3l-1 5H7l1-5H2z"/><rect x="15" y="10" width="3" height="8" rx=".5"/>', '0 0 38 20'),
  rifle: F('<path d="M1 7l8-1 2-2h22l1-1h3v1h8v2h-8v3h-6l-1 2h-6l-2 3h-4l1-4h-2l-1 6H11l1-6H8L1 11z"/><path d="M24 9l2 0 1.5 7h-3z"/>', '0 0 50 20'),
  shotgun: F('<path d="M1 8l9-2 2-2h33v2.2H31v2h11V10H24l-2 1h-6l-1 5h-4l1-5H8L1 12z"/>', '0 0 46 20'),
  sniper: F('<path d="M1 7l9-1 2-2h14v-1h-3V1h12v2h-3v1h17v1.6H43V8H29l-2 3h-6l-1 5h-4l1-5h-3l-6 1H1z"/>', '0 0 56 20'),
  knife: F('<path d="M2 9h10l1-2h2v6h-2l-1-2H2z"/><path d="M15 7h4l15 2.5c-3 1.5-8 3-14 3.5h-5z"/>', '0 0 36 20'),
  blade: F('<path d="M2 9h8l2-3h2v8h-2l-2-3H2z"/><path d="M14 6l20-3-8 5 10 1-10 2 8 5-20-3z"/>', '0 0 38 20'),
};

export const icon = k => I[k] || '';
