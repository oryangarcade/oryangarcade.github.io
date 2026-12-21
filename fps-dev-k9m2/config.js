// 오량 스쿼드 설정값: 무기 · 요원 · 규칙
export const HP = 100, RESPAWN = 4, MATCH_T = 240, WIN_K = 20;
export const EYE = 1.62, EYE_C = 1.18, RAD = 0.38, STEP = 0.55, GRAV = 24, JUMP = 7.4;
export const RUN = 6.2, WALK = 3.3, CROUCH = 2.7;
export const TEAMC = [0x3d8bff, 0xff4655];
export const OUTC = [0x4fb0ff, 0xff3355];

// 무기: dmg 몸통, hd 머리 배수, lg 다리 배수, rof 연사 간격, sp 기본 퍼짐(라디안), mv 이동 퍼짐, spray 연사 퍼짐 증가, kick 반동(위), kx 반동(좌우)
export const W = {
  pistol:  { n: '권총', ic: '🔫', slot: 2, dmg: 26, hd: 3, lg: 0.85, pel: 1, rof: 0.16, auto: false, mag: 12, rl: 1.5, sp: 0.004, mv: 0.035, spray: 0.012, kick: 0.012, kx: 0.004, range: 70, ads: 0.82, zoom: 1.15, col: 0xffe8a0 },
  smg:     { n: '기관단총', ic: '⚡', slot: 1, dmg: 20, hd: 2.5, lg: 0.8, pel: 1, rof: 0.075, auto: true, mag: 30, rl: 1.9, sp: 0.007, mv: 0.012, spray: 0.004, kick: 0.006, kx: 0.006, range: 60, ads: 0.75, zoom: 1.15, col: 0xffe8a0 },
  rifle:   { n: '돌격소총', ic: '🎯', slot: 1, dmg: 27, hd: 4, lg: 0.85, pel: 1, rof: 0.105, auto: true, mag: 25, rl: 2.2, sp: 0.0025, mv: 0.06, spray: 0.009, kick: 0.012, kx: 0.006, range: 120, ads: 0.7, zoom: 1.25, col: 0xfff0b0 },
  shotgun: { n: '샷건', ic: '💥', slot: 1, dmg: 12, hd: 2, lg: 0.8, pel: 10, rof: 0.85, auto: false, mag: 6, rl: 2.4, sp: 0.06, mv: 0.03, spray: 0, kick: 0.05, kx: 0.01, range: 30, ads: 0.85, zoom: 1.1, fall: true, col: 0xffc080 },
  sniper:  { n: '저격총', ic: '🔭', slot: 1, dmg: 110, hd: 1.5, lg: 0.8, pel: 1, rof: 1.25, auto: false, mag: 5, rl: 2.6, sp: 0.06, mv: 0.09, spray: 0, kick: 0.07, kx: 0.01, range: 250, ads: 0.0008, zoom: 3.6, scope: true, col: 0xa8ecff },
  blade:   { n: '칼바람', ic: '🗡️', slot: 3, dmg: 55, hd: 3, lg: 1, pel: 1, rof: 0.32, auto: false, mag: 5, rl: 0, sp: 0.001, mv: 0.003, spray: 0, kick: 0.01, kx: 0, range: 80, ads: 1, zoom: 1, col: 0x9ffcff, ult: true },
};
export const PRIMARY = ['smg', 'rifle', 'shotgun', 'sniper'];
export const WDESC = { smg: '빠른 연사 · 이동 중 강함', rifle: '헤드 한 방 · 만능', shotgun: '근접 한 방', sniper: '몸샷 한 방 · 조준 필수' };

// 요원: q, e = 일반 스킬(쿨타임), x = 궁극기(게이지 100)
export const AG = {
  wind: {
    n: '윈드', role: '타격대', col: 0x3fe3d4, col2: 0xeaffff, ic: '🌪️',
    d: '빠르게 치고 빠지는 돌격형',
    q: { n: '돌풍 대시', ic: '💨', cd: 7, ch: 2, d: '이동 방향으로 순간 돌진 (2회 충전)' },
    e: { n: '상승 기류', ic: '⤴️', cd: 9, d: '높이 뛰어올라 위에서 기습' },
    x: { n: '칼바람', ic: '🗡️', d: '정확한 단검 5개. 처치하면 다시 채워짐' },
  },
  blaze: {
    n: '블레이즈', role: '척후대', col: 0xff8a3d, col2: 0xffe0b0, ic: '🔥',
    d: '적 위치를 밝히고 눈을 멀게 함',
    q: { n: '섬광탄', ic: '✨', cd: 13, d: '던지면 터지는 섬광. 바라본 적은 앞이 안 보여' },
    e: { n: '정찰 펄스', ic: '📡', cd: 17, d: '주변 30m 적 위치를 팀 전체에 4초간 표시' },
    x: { n: '포격', ic: '☄️', d: '조준한 곳에 2초 뒤 거대한 폭발' },
  },
  guard: {
    n: '가디언', role: '감시자', col: 0x67d86a, col2: 0xe6ffd8, ic: '🛡️',
    d: '팀을 지키고 버티는 방어형',
    q: { n: '회복 장치', ic: '💚', cd: 15, d: '나와 주변 아군 체력 회복' },
    e: { n: '방벽', ic: '🧱', cd: 18, d: '조준한 곳에 총알을 막는 벽 (10초)' },
    x: { n: '요새', ic: '🏰', d: '아군 전원 체력 완전 회복 + 방어막 50' },
  },
  shade: {
    n: '섀도', role: '전략가', col: 0xa77bff, col2: 0xeadcff, ic: '🌑',
    d: '시야를 가리고 구역을 장악',
    q: { n: '연막', ic: '🌫️', cd: 14, d: '조준한 곳에 시야를 가리는 연막 (12초)' },
    e: { n: '독구름', ic: '☠️', cd: 17, d: '바닥에 독 장판. 들어온 적은 계속 피해' },
    x: { n: '암흑', ic: '🕳️', d: '적 전원의 시야를 5초간 어둡게' },
  },
};
export const AK = Object.keys(AG);
export const BOT_NAMES = ['깡통봇', '삐빅', '오량봇', '급식봇', '야자봇', '매점봇', '체육봇', '수학봇', '로봇쌤', '철수봇', '영희봇', '배터리', '고철', '볼트'];
export const LVL = { easy: { react: 0.7, err: 0.05, turn: 3.5, skill: 0.25 }, normal: { react: 0.42, err: 0.028, turn: 6, skill: 0.55 }, hard: { react: 0.24, err: 0.014, turn: 10, skill: 0.9 } };
