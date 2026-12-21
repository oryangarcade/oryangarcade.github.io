// 오량 프로토콜 설정값: 무기 · 요원 · 규칙
import { I, WI } from './icons.js?v=21';
export const HP = 100, RESPAWN = 4, MATCH_T = 240, WIN_K = 20;
export const EYE = 1.62, EYE_C = 1.18, RAD = 0.38, STEP = 0.55, GRAV = 27, JUMP = 7.9;
export const RUN = 6.2, WALK = 3.3, CROUCH = 2.7;
export const TEAMC = [0x3d8bff, 0xff4655];
export const OUTC = [0x4fb0ff, 0xff3355];

// 무기: dmg 몸통, hd 머리 배수, lg 다리 배수, rof 연사 간격, sp 기본 퍼짐(라디안), mv 이동 퍼짐, spray 연사 퍼짐 증가, kick 반동(위), kx 반동(좌우)
export const W = {
  pistol:  { n: '권총', ic: WI.pistol, slot: 2, dmg: 26, hd: 3, lg: 0.85, pel: 1, rof: 0.16, auto: false, mag: 12, rl: 1.5, sp: 0.004, mv: 0.035, spray: 0.012, kick: 0.012, kx: 0.004, range: 70, ads: 0.82, zoom: 1.15, col: 0xffe8a0, pen: 0.3, fo: [15, 40, 0.75], price: 0 },
  smg:     { n: '기관단총', ic: WI.smg, slot: 1, dmg: 20, hd: 2.5, lg: 0.8, pel: 1, rof: 0.075, auto: true, mag: 30, rl: 1.9, sp: 0.007, mv: 0.012, spray: 0.004, kick: 0.006, kx: 0.006, range: 60, ads: 0.75, zoom: 1.15, col: 0xffe8a0, pen: 0.3, fo: [15, 35, 0.7], price: 1600 },
  rifle:   { n: '돌격소총', ic: WI.rifle, slot: 1, dmg: 27, hd: 4, lg: 0.85, pel: 1, rof: 0.105, auto: true, mag: 25, rl: 2.2, sp: 0.0025, mv: 0.06, spray: 0.009, kick: 0.012, kx: 0.006, range: 120, ads: 0.7, zoom: 1.25, col: 0xfff0b0, pen: 0.6, fo: [40, 80, 0.85], price: 2900 },
  shotgun: { n: '샷건', ic: WI.shotgun, slot: 1, dmg: 12, hd: 2, lg: 0.8, pel: 10, rof: 0.85, auto: false, mag: 6, rl: 0.5, shell: true, sp: 0.06, mv: 0.03, spray: 0, kick: 0.05, kx: 0.01, range: 30, ads: 0.85, zoom: 1.1, fall: true, col: 0xffc080, pen: 0, price: 1850 },
  sniper:  { n: '저격총', ic: WI.sniper, slot: 1, dmg: 110, hd: 1.5, lg: 0.8, pel: 1, rof: 1.25, auto: false, mag: 5, rl: 2.6, sp: 0.06, mv: 0.09, spray: 0, kick: 0.07, kx: 0.01, range: 250, ads: 0.0008, zoom: 3.6, scope: true, col: 0xa8ecff, pen: 1.2, price: 4700 },
  lmg:     { n: '기관총', ic: WI.lmg, slot: 1, dmg: 22, hd: 2.5, lg: 0.85, pel: 1, rof: 0.07, auto: true, mag: 50, rl: 3.4, sp: 0.006, mv: 0.085, spray: 0.006, kick: 0.009, kx: 0.008, range: 100, ads: 0.72, zoom: 1.2, col: 0xffe0a0, pen: 1.0, fo: [30, 70, 0.8], price: 3200 },
  dmr:     { n: '지정사수', ic: WI.dmr, slot: 1, dmg: 65, hd: 2.3, lg: 0.85, pel: 1, rof: 0.5, auto: false, mag: 10, rl: 2.4, sp: 0.002, mv: 0.07, spray: 0, kick: 0.03, kx: 0.006, range: 150, ads: 0.5, zoom: 1.6, col: 0xfff0c0, pen: 0.8, price: 2500 },
  revolver:{ n: '리볼버', ic: WI.revolver, slot: 2, dmg: 55, hd: 2.9, lg: 0.85, pel: 1, rof: 0.45, auto: false, mag: 6, rl: 2.2, sp: 0.003, mv: 0.05, spray: 0.02, kick: 0.04, kx: 0.008, range: 90, ads: 0.8, zoom: 1.15, col: 0xffe8a0, pen: 0.6, fo: [25, 60, 0.8], price: 800 },
  knife:   { n: '칼', ic: WI.knife, slot: 3, dmg: 50, hd: 1, lg: 1, pel: 1, rof: 0.42, auto: true, mag: 1, rl: 0, sp: 0, mv: 0, spray: 0, kick: 0, kx: 0, range: 2.5, ads: 1, zoom: 1, col: 0xffffff, melee: true },
  blade:   { n: '칼바람', ic: WI.blade, slot: 3, dmg: 55, hd: 3, lg: 1, pel: 1, rof: 0.32, auto: false, mag: 5, rl: 0, sp: 0.001, mv: 0.003, spray: 0, kick: 0.01, kx: 0, range: 80, ads: 1, zoom: 1, col: 0x9ffcff, ult: true },
};
export const PRIMARY = ['smg', 'rifle', 'shotgun', 'sniper', 'lmg', 'dmr'];
export const WDESC = { lmg: '총알 50발 · 벽 뚫기', dmr: '반자동 · 몸 두 방', revolver: '보조 · 헤드 한 방', smg: '빠른 연사 · 이동 중 강함', rifle: '헤드 한 방 · 만능', shotgun: '근접 한 방', sniper: '몸샷 한 방 · 조준 필수' };

// 요원: q, e = 일반 스킬(쿨타임), x = 궁극기(게이지 100)
export const AG = {
  wind: {
    n: '윈드', role: '타격대', col: 0x3fe3d4, col2: 0xeaffff, ic: I.wind, model: 'soldier', tint: 0xc8fff8, deco: ['goggles', 'scarf', 'shoulder'], diff: 2,
    d: '갈고리로 날아다니는 기동형',
    bio: '바람을 다루는 돌격 전문가. 남들보다 먼저 들어가서 먼저 빠진다.',
    q: { n: '바람 갈고리', ic: I.hook, cd: 8, d: '조준한 벽·바닥으로 갈고리를 쏴서 날아감' },
    e: { n: '순풍 길', ic: I.lane, cd: 15, d: '앞으로 바람길을 깔아. 그 위의 아군은 6초간 엄청 빨라짐' },
    x: { n: '태풍의 눈', ic: I.typhoon, d: '4초간 주변 12m 적을 나한테 끌어당김. 그동안 내 총은 안 퍼짐' },
  },
  blaze: {
    n: '블레이즈', role: '척후대', col: 0xff8a3d, col2: 0xffe0b0, ic: I.blaze, model: 'soldier', tint: 0xffd2b0, deco: ['tanks', 'mask', 'band'], diff: 2,
    d: '조종 섬광과 불길로 판을 흔듦',
    bio: '불꽃 장비를 든 정찰병. 팀이 싸우기 전에 판을 깔아준다.',
    q: { n: '조종 섬광', ic: I.flash, cd: 14, d: 'Q로 던진 뒤 마우스로 조종, Q/클릭으로 터뜨림. 바라본 적은 앞이 하얘짐' },
    e: { n: '화염 부메랑', ic: I.boomer, cd: 12, d: '앞으로 날아갔다 돌아오는 불 부메랑. 지나간 적마다 35 피해' },
    x: { n: '화염 폭주', ic: I.fire, d: '7초간 빨라지고 지나간 자리에 불길을 남김' },
  },
  guard: {
    n: '가디언', role: '감시자', col: 0x67d86a, col2: 0xe6ffd8, ic: I.guard, model: 'xbot', tint: 0xe8ffe8, suit: 0x26402c, deco: ['helm', 'shieldback', 'pauldron'], diff: 1,
    d: '막고 띄우고 묶는 방어형',
    bio: '전투 로봇 껍데기를 입은 방어 담당. 쉽고 튼튼해서 입문용으로 좋아.',
    q: { n: '반사 방패', ic: I.shield, cd: 12, d: '4초간 앞에서 오는 총알을 전부 막음 (그동안 못 쏨)' },
    e: { n: '점프 패드', ic: I.pad, cd: 16, d: '밟으면 높이 튀어오르는 패드 설치 (아군용)' },
    x: { n: '중력 감옥', ic: I.grav, d: '조준한 곳 8m 안의 적을 6초간 바닥에 묶고 느리게' },
  },
  shade: {
    n: '섀도', role: '전략가', col: 0xa77bff, col2: 0xeadcff, ic: I.shade, model: 'xbot', tint: 0xe6dcff, suit: 0x2a2140, deco: ['hood', 'cape', 'horns'], diff: 3,
    d: '조종 연막과 시간 왜곡',
    bio: '그림자 속에서 판을 짜는 전략가. 연막 하나로 싸움의 방향을 바꾼다.',
    q: { n: '조종 연막', ic: I.smoke, cd: 14, d: 'Q로 날린 뒤 마우스로 조종, Q/클릭으로 원하는 곳에 연막' },
    e: { n: '시간 왜곡', ic: I.warp, cd: 16, d: '던진 곳에 5초간 시간이 느려지는 구체 (적 이동·연사 느려짐)' },
    x: { n: '위치 교환', ic: I.swap, d: '조준한 적과 순간 자리 바꾸기 (45m)' },
  },
  bolt: {
    n: '볼트', role: '척후대', col: 0xffd21f, col2: 0xfff4b0, ic: I.bolt, model: 'robot', tint: 0xffffff, deco: ['antenna', 'pauldron'], diff: 2,
    d: '끌어당기고 들이받는 근접형',
    bio: '오량고 과학실에서 깨어난 로봇. 자석으로 끌어당기고 몸으로 들이받는다.',
    q: { n: '자기 지뢰', ic: I.mine, cd: 14, d: '밟은 적을 끌어당기고 느리게 + 위치 노출' },
    e: { n: '충전 펀치', ic: I.punch, cd: 12, d: '앞으로 돌진하며 부딪힌 적에게 65 피해 + 날려버림' },
    x: { n: '오버클럭', ic: I.gear, d: '7초간 연사 1.8배, 총알 무한, 반동 없음' },
  },
  frost: {
    n: '프로스트', role: '감시자', col: 0x7fd6ff, col2: 0xeefaff, ic: I.frost, model: 'xbot', tint: 0xe0f6ff, suit: 0xdfe9f2, deco: ['fur', 'crystals', 'band'], diff: 2,
    d: '얼려서 묶고 미끄러지는 견제형',
    bio: '차가운 머리로 싸우는 감시자. 들어오는 적은 전부 느려진다.',
    q: { n: '조종 얼음탄', ic: I.shard, cd: 13, d: 'Q로 날린 뒤 조종, 터진 곳 적을 1.6초 얼림 (+20)' },
    e: { n: '얼음 슬라이드', ic: I.slide, cd: 10, d: '3초간 얼음을 타고 빠르게 미끄러짐' },
    x: { n: '얼음 관', ic: I.coffin, d: '3초간 무적+체력 회복, 끝나면 주변 6m에 60 피해' },
  },
  raven: {
    n: '레이븐', role: '타격대', col: 0xff3d6e, col2: 0xffd0dc, ic: I.raven, model: 'soldier', tint: 0x8a8d99, deco: ['beak', 'coat', 'band'], diff: 3,
    d: '되감기와 흡혈의 암살자',
    bio: '보이지 않는 곳에서 나타나는 암살자. 처치할수록 강해진다.',
    q: { n: '역행', ic: I.rewind, cd: 14, d: '3초 전 위치와 체력으로 되돌아감' },
    e: { n: '까마귀 떼', ic: I.crow, cd: 16, d: 'E로 날린 뒤 마우스로 조종. 닿은 적은 시야가 어두워지고 위치가 드러남' },
    x: { n: '피의 계약', ic: I.blood, d: '체력 40% 소모, 10초간 피해량의 60% 흡혈 + 피해 20% 증가' },
  },
  nova: {
    n: '노바', role: '감시자', col: 0xff8fd8, col2: 0xffe8f6, ic: I.nova, model: 'xbot', tint: 0xfff0f8, suit: 0xf3eef2, deco: ['halo', 'wings', 'shoulder'], diff: 1,
    d: '치유·계단·부활 지원형',
    bio: '빛으로 팀을 지키는 지원가. 쓰러진 동료를 다시 일으킨다.',
    q: { n: '치유의 끈', ic: I.tether, cd: 14, d: '조준한(없으면 가까운) 아군과 연결해 6초간 둘 다 회복' },
    e: { n: '빛의 계단', ic: I.stairs, cd: 16, d: '조준한 곳에 높은 곳으로 올라가는 계단을 만듦 (12초)' },
    x: { n: '재기', ic: I.revive, d: '죽은 아군 전원을 내 옆에서 바로 부활' },
  },
  spark: {
    n: '스파크', role: '척후대', col: 0xc6ff3d, col2: 0xf2ffd0, ic: I.spark, model: 'robot', tint: 0x9dff6a, deco: ['coil', 'antenna'], diff: 2,
    d: '레이더로 찾고 번개로 지지는 정보형',
    bio: '오량고 방송실 장비를 몸에 단 로봇. 적이 어디 숨었는지 제일 먼저 안다.',
    q: { n: '레이더 파동', ic: I.radar, cd: 15, d: '주변 30m 적 위치를 3초간 벽 너머로 보여줌' },
    e: { n: '전기 울타리', ic: I.fence, cd: 14, d: '조준한 곳에 10초짜리 전기 울타리. 총알을 막고, 지나가는 적 30 피해 + 느려짐' },
    x: { n: '낙뢰', ic: I.storm, d: '조준한 곳에 1.4초 뒤 번개가 떨어짐. 4m 안 최대 120 피해' },
  },
  tide: {
    n: '타이드', role: '감시자', col: 0x3a8bff, col2: 0xd6e8ff, ic: I.tide, model: 'xbot', tint: 0xdbe9ff, suit: 0x1c2f55, deco: ['dome', 'airtank'], diff: 1,
    d: '물벽으로 막고 해일로 밀어내는 방어형',
    bio: '수영부 에이스 출신 감시자. 물길을 막고 터뜨려서 자리를 지킨다.',
    q: { n: '물의 장벽', ic: I.wall2, cd: 16, d: '조준한 곳에 8초간 총알도 막는 물벽을 세움' },
    e: { n: '샘물', ic: I.spring, cd: 18, d: '발밑에 6초간 아군 회복 샘 (초당 15)' },
    x: { n: '해일', ic: I.wave, d: '앞으로 큰 파도를 보냄. 맞은 적 45 피해 + 밀려나고 느려짐' },
  },
  ghost: {
    n: '고스트', role: '타격대', col: 0xd8dee8, col2: 0xffffff, ic: I.ghost, model: 'soldier', tint: 0x5a5f6b, deco: ['hood', 'cape'], diff: 3,
    d: '순간이동과 투명화의 암살형',
    bio: '아무도 본 적 없는 오량고 7대 불가사의. 보였다면 이미 늦었다.',
    q: { n: '그림자 도약', ic: I.blink, cd: 9, d: '보는 방향으로 8m 순간이동' },
    e: { n: '투명 망토', ic: I.cloak, cd: 16, d: '4초간 거의 안 보이게 됨 (총 쏘면 풀림)' },
    x: { n: '유령 사냥', ic: I.hunt, d: '8초간 모든 적 위치가 보이고 빨라짐. 처치하면 도약 쿨 초기화' },
  },
  echo: {
    n: '에코', role: '전략가', col: 0xffb02e, col2: 0xfff0d0, ic: I.echo, model: 'xbot', tint: 0xfff1dc, suit: 0x3a2a12, deco: ['headphones', 'speaker'], diff: 2,
    d: '소리로 흔들고 공명으로 지키는 지원형',
    bio: '음악실 스피커를 개조한 전략가. 적은 흔들고 아군은 단단하게.',
    q: { n: '음파탄', ic: I.sonic, cd: 13, d: '터진 곳 5m 적 20 피해 + 2.5초간 화면이 흔들리고 느려짐' },
    e: { n: '소리 표식', ic: I.mark, cd: 15, d: '꽂은 곳 12m 안 적을 6초 동안 1.5초마다 드러냄' },
    x: { n: '공명장', ic: I.reso, d: '8초간 내 주변 7m 아군은 받는 피해 40% 감소' },
  },
};
export const AK = Object.keys(AG);
export const MAPS = { plaza: { n: '오량 광장', d: '해 질 녘 학교 앞 광장 · 가운데 단상' }, harbor: { n: '컨테이너 항구', d: '밤 항구 · 컨테이너 골목전' }, roof: { n: '오량고 옥상', d: '맑은 낮 옥상 · 물탱크와 계단실' }, yard: { n: '오량 공사장', d: '폭탄전용 · A 길목 · 미드 · B 길목' } };
export const MAPK = Object.keys(MAPS);
export const BOT_NAMES = ['깡통봇', '삐빅', '오량봇', '급식봇', '야자봇', '매점봇', '체육봇', '수학봇', '로봇쌤', '철수봇', '영희봇', '배터리', '고철', '볼트'];
export const LVL = { easy: { react: 0.7, err: 0.05, turn: 3.5, skill: 0.25 }, normal: { react: 0.42, err: 0.028, turn: 6, skill: 0.55 }, hard: { react: 0.24, err: 0.014, turn: 10, skill: 0.9 } };
