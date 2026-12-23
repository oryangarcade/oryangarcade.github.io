// ===== 게임 데이터: 구역, 생물, 강화, 무기, 모듈 =====
const T = 40, W = 100, H = 306;              // 타일 크기(px), 가로/세로 칸 수. 10px = 1m
const RELAYS = [62, 137, 212];              // 중계기가 있는 줄 (약 250/550/850m)
const ARENA = 286;                          // 보스방 중심 줄
const ZONES = [
  { n: '네온 산호초', sub: '0–250m', row: 0,   rock: '#06222c', line: '#1fe3cf', alt: '#ff5f7e', top: '#0f7f96', bot: '#08465c', dark: .06 },
  { n: '해파리 협곡', sub: '250–550m', row: 62,  rock: '#0b1a2e', line: '#5aa2ff', alt: '#c8ff4d', top: '#0c3a66', bot: '#0a2244', dark: .55 },
  { n: '열수구 지대', sub: '550–850m', row: 137, rock: '#210f12', line: '#ff7b2e', alt: '#ffd23f', top: '#3a1a1c', bot: '#220d14', dark: .74 },
  { n: '심연',       sub: '850m 아래', row: 212, rock: '#08090f', line: '#e4f0ff', alt: '#ff2d55', top: '#0b0d18', bot: '#040509', dark: .9 },
];
// ===== 등급 =====
const GRADES = [
  { n: '일반', c: '#a9bcc6', w: 100, hp: 1, v: 1, xp: 1 },
  { n: '레어', c: '#4da3ff', w: 36, hp: 1.6, v: 2.2, xp: 2 },
  { n: '에픽', c: '#c77dff', w: 11, hp: 2.8, v: 5, xp: 5 },
  { n: '레전드', c: '#ffc53d', w: 1.1, hp: 6, v: 17, xp: 16 },
  { n: '미스틱', c: '#ff4f7b', w: .045, hp: 12, v: 65, xp: 60 },
  { n: '종결', c: '#ffffff', w: .0022, hp: 24, v: 420, xp: 300 },
];
// ai: school 떼 / wander 배회 / flee 도망 / puff 부풀기 / chase 추격 / charge 돌진 / drift 떠다님 / shoot 원거리 / ambush 매복 / whale 거대
// 등급|이름|모양|색1|색2|행동|반지름|평균 길이cm|설명
const RAW = [`
0|네온 테트라|fish|#3dfff0|#ff5f7e|school|11|6|떼로 몰려다닌다. 콤보 쌓기 좋다.
0|라인 엔젤|angel|#ffd23f|#ff5f7e|wander|18|22|느긋하다. 초보 잠수부의 친구.
0|민트 자리돔|fish|#7dffb0|#1fe3cf|school|12|11|산호 틈에서 잠을 잔다.
0|체리 흰동가리|fish|#ff7a59|#ffffff|wander|14|12|집이 있는 물고기는 멀리 가지 않는다.
0|픽셀 복어|puffer|#ff8fb0|#ffffff|puff|17|28|가까이 가면 부풀어 가시를 세운다.
1|데이터 장어|eel|#8dff6a|#1fe3cf|chase|15|95|얕은 바다의 추격자.
1|초승달 해마|seahorse|#ffb84d|#fff1b8|wander|16|14|꼬리로 산호를 붙잡고 잔다.
1|유리 새우|shrimp|#b8fff6|#ff5f7e|school|11|8|속이 다 비친다.
1|라임 거북복|puffer|#d4ff4d|#1fe3cf|flee|16|30|네모나지만 의외로 빠르다.
2|무지개 비늘돔|angel|#ff6ad5|#ffd23f|flee|22|60|비늘마다 다른 색을 낸다.
2|바늘 청새치|pike|#4dc3ff|#ffffff|charge|24|210|빨간 선이 보이면 옆으로 피할 것.
2|네온 바다거북|turtle|#5cffa0|#ffd23f|wander|30|120|등껍질에 도시 지도가 새겨져 있다.
3|황금 산호왕|lion|#ffc53d|#ff5f7e|shoot|26|75|산호초의 진짜 주인.
3|새벽 만타|ray|#ffe08a|#ff8fb0|whale|46|380|해가 뜰 때만 올라온다고 한다.
4|분홍 용궁사자|dragon|#ff7ac8|#ffe9a8|flee|26|340|마지막 목격담이 40년 전이다.
5|첫 번째 빛|seahorse|#ffffff|#3dfff0|flee|24|77|도시의 전등이 처음 켜진 날 태어났다.`, `
0|홀로 해파리|jelly|#c79bff|#5aa2ff|drift|24|45|닿으면 감전된다. 멀리서 쏘자.
0|은빛 멸치|fish|#cfe6ff|#5aa2ff|school|9|9|수천 마리가 한 몸처럼 움직인다.
0|협곡 날치|pike|#6fe0ff|#c8ff4d|flee|15|35|물속에서도 나는 줄 안다.
0|보라 전갱이|fish|#a98bff|#ffffff|school|14|32|협곡 물살을 거슬러 오른다.
0|네온 꼬치|pike|#c8ff4d|#ffffff|charge|21|130|빨간 선이 보이면 옆으로 피할 것.
1|글리치 오징어|squid|#ff6ad5|#5aa2ff|flee|18|48|눈치채면 순간 가속으로 도망간다.
1|레이저 가오리|ray|#5aa2ff|#c8ff4d|shoot|27|150|거리를 두고 빛 덩어리를 쏜다.
1|달 앵무조개|nautilus|#ffe2b0|#c79bff|drift|20|26|5억 년째 같은 모양이다.
1|독구름 해파리|jelly|#c8ff4d|#3dff9a|drift|28|70|초록빛은 경고다.
2|전파 문어|squid|#ff9d5c|#ff4f7b|shoot|26|180|팔마다 다른 주파수를 낸다.
2|협곡 바다뱀|eel|#5affd9|#5aa2ff|chase|20|260|좁은 틈일수록 빠르다.
2|거울 개복치|angel|#dfeaff|#c79bff|wander|36|240|멍해 보이지만 다 보고 있다.
3|천둥 해파리|jelly|#fff27a|#5aa2ff|drift|40|210|몸속에서 작은 번개가 친다.
3|은하 만타|ray|#8f9bff|#ffffff|whale|52|520|등에 별자리가 떠 있다.
4|협곡의 여제|jelly|#ff8df0|#ffe9ff|drift|46|600|촉수 끝을 본 사람이 없다.
5|유리 용|dragon|#e8fbff|#8f9bff|flee|30|900|그림자가 없다. 사진에도 안 찍힌다.`, `
0|용암 새우|shrimp|#ff7b2e|#ffd23f|school|13|15|뜨겁지만 가볍고 비싸다.
0|숯불 볼락|fish|#ff5a3c|#ffd23f|wander|18|40|배가 숯처럼 빛난다.
0|재 가자미|ray|#d8a07a|#ff7b2e|wander|22|55|재 속에 숨는 게 특기.
0|황동 복어|puffer|#ffb84d|#ff4d4d|puff|21|38|두드리면 종소리가 난다.
0|마그마 장어|eel|#ff9a3d|#ff2d55|chase|20|170|한번 물면 놓지 않는다.
1|플라즈마 쏠배감펭|lion|#ff4d4d|#ffd23f|shoot|24|46|세 갈래로 불꽃을 뿜는다.
1|유황 해파리|jelly|#ffe34d|#ff7b2e|drift|28|80|가까이 가면 코가 매울 것 같다.
1|증기 오징어|squid|#ffcfb0|#ff5a3c|flee|22|90|먹물 대신 증기를 뿜는다.
1|철갑 투구조개|nautilus|#ff8a5c|#c9b8a8|drift|26|52|껍데기가 진짜 철이다.
2|톱상어|shark|#ffd23f|#ff4d4d|charge|34|420|열수구의 포식자. 돌진을 피하고 반격.
2|불꽃 거북|turtle|#ff6b3d|#ffe34d|wander|34|160|등에서 작은 화산이 분화한다.
2|용접공 가재|shrimp|#6fd8ff|#ff7b2e|shoot|26|65|집게로 파란 불꽃을 튀긴다.
3|태양 만타|ray|#ffdd55|#ff3d2e|shoot|48|480|지나간 자리의 물이 끓는다.
3|흑요석 상어|shark|#ff3d5a|#ffb84d|charge|44|610|이빨이 유리보다 날카롭다.
4|불사조 쏠배감펭|lion|#ff8a1f|#fff3b0|shoot|34|130|쓰러져도 재에서 다시 헤엄친다.
5|지구의 심장|nautilus|#ffffff|#ff4d2e|drift|42|300|천천히 뛰고 있다.`, `
0|심연 등불|fish|#aee9ff|#ffffff|school|14|18|어둠 속에서 길을 알려준다.
0|눈먼 도끼고기|angel|#9fb3c8|#ff2d55|school|16|12|눈 대신 배로 본다.
0|유령 해파리|jelly|#dfe9ff|#9fc4ff|drift|30|140|빛을 비추면 사라진 것처럼 보인다.
0|검은 채찍장어|eel|#ff5a7e|#e4f0ff|chase|20|230|어둠보다 조금 더 검다.
0|바늘니 심해어|pike|#e4f0ff|#ff2d55|charge|24|95|입을 다물지 못한다.
1|아귀|angler|#ff2d55|#ffe9a8|ambush|34|110|저 불빛, 정말 보물일까?
1|잉크 문어|squid|#8a9bff|#ff2d55|flee|28|210|먹물 속에 또 먹물이 있다.
1|서리 갈치|dragon|#cfeeff|#ffffff|wander|18|320|몸 전체가 거울이다.
1|백골 새우|shrimp|#ffffff|#ff2d55|school|15|24|껍데기만 남은 줄 알았다.
2|코드 서펀트|eel|#7dffea|#ff2d55|chase|28|700|몸에 알 수 없는 신호가 흐른다.
2|심연 앵무조개|nautilus|#b7a4ff|#ff2d55|shoot|32|88|껍데기 안에서 누군가 두드린다.
2|왕아귀|angler|#ffb03d|#ff2d55|ambush|46|260|불빛이 세 개면 도망치자.
3|유령고래|whale|#9fc4ff|#ffffff|whale|74|2400|온순하다. 노래는 1,000km를 간다.
3|메갈로 섀도|shark|#ff2d55|#e4f0ff|charge|56|1500|멸종했다고 배웠다.
4|별 삼킨 고래|whale|#ffe08a|#ff6ad5|whale|86|3300|뱃속에 밤하늘이 있다.
5|신호의 근원|dragon|#ffffff|#ff2d55|chase|38|1150|네가 듣던 그 신호. 이쪽을 보고 있다.`];
const AIHP = { school: .7, wander: 1.1, flee: .9, puff: 1.4, chase: 1.3, charge: 1.4, drift: 1.1, shoot: 1.3, ambush: 1.5, whale: 1.6 };
const AISP = { school: 95, wander: 55, flee: 180, puff: 45, chase: 135, charge: 85, drift: 30, shoot: 58, ambush: 225, whale: 42 };
const AIDMG = { puff: 5, chase: 6, charge: 8, drift: 6, shoot: 6, ambush: 9 };
const SPECIES = RAW.flatMap((t, z) => t.trim().split('\n').map((l, i) => {
  const [g, n, shape, c, c2, ai, r, cm, d] = l.split('|'), G = GRADES[g], R = +r;
  return { id: 'z' + z + '_' + i, n, z, g: +g, shape, c, c2, ai, r: R, cm: +cm, d,
    hp: Math.round([11, 62, 230, 600][z] * G.hp * AIHP[ai]), v: Math.round([8, 22, 66, 175][z] * G.v * (.8 + R / 60)),
    xp: Math.round([4, 9, 16, 26][z] * G.xp), w: R < 16 ? 1 : R < 25 ? 2 : R < 40 ? 3 : 4,
    sp: AISP[ai] * (1 + z * .1) * (ai === 'flee' && g > 3 ? 1.1 : 1), dmg: AIDMG[ai] ? Math.round(AIDMG[ai] * [1, 1.3, 1.55, 1.9][z] * (g > 2 ? 1.25 : 1)) : 0 };
}));
const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));
// ===== 스킬 트리: 가운데서 여섯 갈래로 퍼지는 지도. [가지, 이름, 설명, 최대, 자리, 그림] =====
const BRANCH = { atk: ['화력', '#ff6b6b', -90], cri: ['급소', '#ff9a4d', -30], inc: ['장사', '#ffd23f', 30], exp: ['탐사', '#b78cff', 90], mov: ['기동', '#5ab8ff', 150], sur: ['생존', '#4df0dc', 210] };
const NODE = {
  dmg: ['atk', '예리한 촉', '피해 +7%', 5, 0, 'M4 20L17 7M12 4h8v8'], rate: ['atk', '빠른 손', '연사 +5%', 5, 1, 'M5 5l7 7-7 7M12 5l7 7-7 7'], range: ['atk', '긴 사거리', '사거리 +12%', 3, 2, 'M3 12h18M16 7l5 5-5 5'], dbl: ['atk', '예비 탄', '한 발 더 나갈 확률 +12%', 3, 3, 'M4 8h13M4 16h13M14 5l4 3-4 3M14 13l4 3-4 3'], prc: ['atk', '관통 촉', '탄환이 적 하나를 더 꿰뚫음', 1, 4, 'M3 12h18M9 5v14M15 5v14'], flow: ['atk', '사냥의 흐름', '콤보 10 이상이면 피해 +25%', 1, 5, 'M4 14c4-8 6 6 10-2s4-4 6-4'], prep: ['atk', '무장 출격', '공격 모듈 하나를 달고 잠수', 1, 6, 'M12 3l8 4v6c0 4-4 7-8 8-4-1-8-4-8-8V7z'],
  crit: ['cri', '급소 찾기', '치명타 확률 +5%', 5, 0, 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 2v5M12 17v5M2 12h5M17 12h5'], critd: ['cri', '깊은 상처', '치명타 피해 +30%', 3, 1, 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z'], exec: ['cri', '약점 노출', '체력 30% 아래인 적에게 피해 +15%', 3, 2, 'M5 5l14 14M19 5L5 19'], hunt: ['cri', '대물 사냥꾼', '에픽 이상에게 피해 +12%', 4, 3, 'M3 12c5-7 11-7 15 0-4 7-10 7-15 0zM18 12l4-4v8z'], boss: ['cri', '거인 사냥', '보스 피해 +20%', 3, 4, 'M5 9l3-5 4 4 4-4 3 5v6l-7 5-7-5z'], cc: ['cri', '급소의 리듬', '치명타로 잡으면 콤보 +1', 1, 5, 'M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z'], hook: ['cri', '대물 낚시꾼', '줄다리기 힘 2배, 에픽 이상 값 +20%', 1, 6, 'M12 3v11a4 4 0 11-8 0M12 3h4'],
  val: ['inc', '좋은 거래', '모든 값 +5%', 5, 0, 'M12 3v18M17 7H10a3 3 0 000 6h4a3 3 0 010 6H6'], sack: ['inc', '정리 정돈', '가방 +2칸', 5, 1, 'M5 9h14v12H5zM8 9V6a4 4 0 018 0v3'], qst: ['inc', '단골 손님', '의뢰 보상 +20%', 3, 2, 'M6 3h12v18l-6-4-6 4z'], keep: ['inc', '튼튼한 끈', '비상 탈출해도 가방 +15% 더 건짐', 3, 3, 'M8 12a4 4 0 014-4h4a4 4 0 010 8h-2M16 12a4 4 0 01-4 4H8a4 4 0 010-8h2'], frs: ['inc', '신선 배송', '산소를 30% 넘게 남기고 돌아오면 값 +8%', 3, 4, 'M12 3v18M4 7l16 10M20 7L4 17'], cmb: ['inc', '리듬감', '콤보 유지 +0.5초', 4, 5, 'M12 6v6l4 3M12 3a9 9 0 100 18 9 9 0 000-18z'], twin: ['inc', '흥정의 달인', '15% 확률로 값이 2배', 1, 6, 'M8 8a5 5 0 100 8 5 5 0 000-8zM16 8a5 5 0 110 8'],
  luck: ['exp', '낚시꾼의 감', '레전드 이상 출현 +15%', 5, 0, 'M12 12c-6-8 6-8 0 0 8-6 8 6 0 0 6 8-6 8 0 0-8 6-8-6 0 0z'], gold: ['exp', '황금 눈', '황금 개체 확률 +40%', 3, 1, 'M2 12c5-7 15-7 20 0-5 7-15 7-20 0zM12 9a3 3 0 100 6 3 3 0 000-6z'], sonar: ['exp', '고급 소나', '대기시간 -30%, 캡슐까지 표시', 1, 2, 'M12 12L19 5M12 3a9 9 0 109 9M12 8a4 4 0 104 4'], exp: ['exp', '관찰 일지', '경험치 +10%', 4, 3, 'M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM9 9h6M9 13h6'], caps: ['exp', '캡슐 탐지', '구역마다 데이터 캡슐 +1', 2, 4, 'M12 3l8 5v8l-8 5-8-5V8z'], ngt: ['exp', '밤의 사냥꾼', '밤 잠수에서 레전드 이상 +40%', 1, 5, 'M20 14A8 8 0 1110 4a7 7 0 0010 10z'], myth: ['exp', '전설의 부름', '미스틱·종결 출현 2배, 모듈 선택지 4장', 1, 6, 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'],
  swim: ['mov', '물살 타기', '이동 속도 +4%', 5, 0, 'M3 9c3-4 6 4 9 0s6 4 9 0M3 15c3-4 6 4 9 0s6 4 9 0'], dash: ['mov', '순간 추진', '대시 대기시간 -14%', 3, 1, 'M13 2L5 13h6l-1 9 9-12h-7z'], spr: ['mov', '전력 질주', '산소 25% 아래에서 속도 +12%', 2, 2, 'M4 18l6-6 4 4 7-9M21 7v5M21 7h-5'], ghost: ['mov', '잔상 대시', '대시 중에 피해를 받지 않음', 1, 3, 'M6 20V10a6 6 0 0112 0v10l-3-2-3 2-3-2z'], ram: ['mov', '돌진 타격', '대시로 부딪치면 작살 2발만큼 피해', 3, 4, 'M4 12h9M13 6l7 6-7 6z'], lgt: ['mov', '가벼운 몸', '가방이 절반 아래면 속도 +7%', 2, 5, 'M20 4C10 4 5 10 5 19c8 0 15-5 15-15zM5 19l8-8'], dd: ['mov', '이중 추진', '대시를 두 번 연달아 쓸 수 있음', 1, 6, 'M4 6l6 6-6 6M13 6l6 6-6 6'],
  o2: ['sur', '깊은 호흡', '최대 산소 +7%', 5, 0, 'M9 14a5 5 0 100-10 5 5 0 000 10zM17 20a3 3 0 100-6 3 3 0 000 6z'], armor: ['sur', '두꺼운 피부', '받는 피해 -8%', 5, 1, 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'], vent: ['sur', '산소꽃 돌보기', '산소꽃 회복 +30%', 3, 2, 'M12 21v-9M12 12c-7 0-7-8-7-8s7 0 7 8zM12 12c7 0 7-8 7-8s-7 0-7 8z'], press: ['sur', '수압 적응', '한계 수심 +40m', 3, 3, 'M12 3v18M6 15l6 6 6-6M5 6h14'], refil: ['sur', '중계기 정비', '중계기 산소를 한 번 더 받음', 1, 4, 'M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5'], clm: ['sur', '침착함', '가만히 있으면 산소 소모 -20%', 2, 5, 'M4 12h4l2-6 4 12 2-6h4'], life: ['sur', '마지막 숨', '산소가 바닥나면 한 번 조금 채워서 부활', 1, 6, 'M12 21C5 15 3 11 5 7c2-3 6-2 7 1 1-3 5-4 7-1 2 4 0 8-7 14z'],
};
const TREE = {}; for (const k in NODE) { const [b, n, d, m, i, ico] = NODE[k], q = [[150, 0], [272, -15], [268, 16], [392, -20], [388, 21], [376, 1], [505, 0]][i], a = (BRANCH[b][2] + q[1]) * Math.PI / 180, sib = Object.keys(NODE).filter(j => NODE[j][0] === b), par = [[], [0], [0], [1], [2], [1, 2], [5]][i].map(j => sib[j]).join(','); TREE[k] = [b, n, d, m, Math.cos(a) * q[0], Math.sin(a) * q[0], par || null, ico, i]; }
// ===== 하루: 오전 → 오후 → 밤, 날마다 비싸게 팔리는 종류가 바뀐다 =====
const SLOT = ['오전', '오후', '밤'], KINDS = { fish: '비늘 물고기', angel: '납작 물고기', puffer: '복어', eel: '장어', jelly: '해파리', squid: '오징어·문어', ray: '가오리', pike: '창주둥이', shrimp: '새우·가재', lion: '쏠배감펭', turtle: '거북', shark: '상어', nautilus: '앵무조개' };
const today = d => { const L = Object.keys(KINDS).slice(0, 11); return [L[(d * 7 + 4) % 11], L[(d * 5 + 9) % 11]]; };
const UPS = {
  tank:  { n: '산소통', d: l => `산소 용량 ${Math.round(100 + l * 14 / .9)}%`, max: 10, cost: l => 70 * 2.1 ** l, ico: 'M9 3h6v3H9zM7 8h10v13H7zM7 13h10' },
  power: { n: '작살 위력', d: l => `한 발 피해 ${Math.round(10 * 1.3 ** l)}`, max: 14, cost: l => 80 * 1.98 ** Math.min(l, 8) * 1.6 ** Math.max(0, l - 8), ico: 'M3 21L18 6M13 4h7v7M5 15l4 4' },
  suit:  { n: '잠수복', d: l => ['250m까지 안전', '550m까지 안전', '850m까지 안전', '어디든 안전'][l], max: 3, cost: l => [500, 6000, 38000][l], ico: 'M12 3a5 5 0 015 5v3l3 4-3 1v5H7v-5l-3-1 3-4V8a5 5 0 015-5zM9 9h6' },
  bag:   { n: '채집 가방', d: l => `${14 + l * 5}칸`, max: 10, cost: l => 90 * 2.1 ** l, ico: 'M5 9h14v12H5zM8 9V6a4 4 0 018 0v3M5 14h14' },
  fin:   { n: '추진기', d: l => `속도 ${100 + l * 7}%`, max: 8, cost: l => 90 * 2.3 ** l, ico: 'M4 12c5-7 11-7 16 0-5 7-11 7-16 0zM12 7v10' },
  light: { n: '탐조등', d: l => `밝기 ${100 + l * 22}%`, max: 5, cost: l => 120 * 2.8 ** l, ico: 'M4 9h6v6H4zM10 9l10-5v16l-10-5' },
};
const GUNS = {
  harpoon: { n: '작살총', d: '기본에 충실한 한 발. 균형이 좋다.', cost: 0, rate: .42, spd: 900, dmg: 1, life: .62, num: 1, spread: 0, c: '#9ffcf2' },
  scatter: { n: '산탄 작살', d: '다섯 갈래로 퍼진다. 붙을수록 강하다.', cost: 1500, rate: .68, spd: 820, dmg: .52, life: .42, num: 5, spread: .13, c: '#ffd23f' },
  tesla:   { n: '전격포', d: '맞은 적에서 옆의 둘에게 번개가 튄다.', cost: 12000, rate: .5, spd: 1050, dmg: 1.05, life: .5, num: 1, spread: 0, chain: 2, c: '#8fb8ff' },
  torpedo: { n: '소닉 어뢰', d: '느리지만 넓게 터진다. 떼를 쓸어 담는다.', cost: 60000, rate: .95, spd: 560, dmg: 2.2, life: 1.1, num: 1, spread: 0, boom: 120, c: '#ff8a5c' },
};
// k: atk 공격 / sur 생존 / inc 수익
const MODS = {
  pierce: { n: '관통 탄두', d: '탄환이 적을 하나 더 꿰뚫는다', k: 'atk' },
  multi:  { n: '이중 사격', d: '한 번에 한 발 더 쏜다', k: 'atk', max: 3 },
  over:   { n: '과충전', d: '네 번째 발마다 피해 3배', k: 'atk', max: 2 },
  chain:  { n: '연쇄 전류', d: '명중하면 가까운 적에게 번개가 튄다', k: 'atk', max: 3 },
  rapid:  { n: '급속 장전', d: '연사 속도 +25%', k: 'atk' },
  homing: { n: '유도 장치', d: '탄환이 적을 향해 휜다', k: 'atk', max: 2 },
  boom:   { n: '폭발 포획', d: '잡은 자리에서 폭발이 일어난다', k: 'atk', max: 3 },
  frost:  { n: '빙결 탄', d: '맞은 적이 2초 동안 느려진다', k: 'atk', max: 1 },
  breath: { n: '산소 흡수', max: 2, d: '한 마리 잡을 때마다 산소가 조금 찬다', k: 'sur' },
  shield: { n: '반사 보호막', d: '12초마다 피해를 한 번 막는다', k: 'sur', max: 2 },
  turbo:  { n: '터보 핀', d: '이동 속도 +15%', k: 'sur', max: 3 },
  reserve: { n: '예비 산소', d: '최대 산소가 늘고 바로 회복', k: 'sur' },
  pack:   { n: '압축 배낭', d: '가방 +5칸', k: 'inc' },
  gold:   { n: '황금 스캐너', d: '황금 개체가 3배 자주 보인다', k: 'inc', max: 2 },
  lucky:  { n: '프리미엄 태그', d: '잡은 것의 값 +20%', k: 'inc' },
  combo:  { n: '콤보 회로', d: '콤보가 2초 더 이어진다', k: 'inc', max: 3 },
  risk:   { n: '위험 수당', d: '산소 30% 아래에서 피해와 값 +50%', k: 'inc', max: 2 },
};
const KIND = { atk: ['공격', '#ff6b6b', 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z'], sur: ['생존', '#4df0dc', 'M12 21C5 15 3 11 5 7c2-3 6-2 7 1 1-3 5-4 7-1 2 4 0 8-7 14z'], inc: ['수익', '#ffd23f', 'M12 2l9 7-9 13L3 9zM3 9h18M12 22L8 9l4-7 4 7z'] };
