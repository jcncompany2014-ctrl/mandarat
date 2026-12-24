// 글에서 목표 읽기 — 여러 목표 · 재는 값 · 달마다 · 한도 · 마감 · 나눠 적기(src/lib/goalText.ts, kindSuggest.ts). 세 언어의 말뭉치로 고정한다.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const { suggestKind } = require('../src/lib/kindSuggest');
const NOW = new Date(2026, 11, 22);

/** 한 줄로 — 'lt:9%=체지방 + ge:31kg=근육량' · 'count:24권' · 'w3' · 'd135' · 'once' */
const show = (text, l) => {
  const s = suggestKind(text, l, NOW);
  if (!s) return null;
  const one = (c) => (c.kind === 'habit' ? (c.perWeek && !(c.days ?? []).length ? `w${c.perWeek}` : `d${c.days.join('')}`)
    : c.kind === 'count' ? `count:${c.goal}${c.unit}${c.step && c.step !== 1 ? `/${c.step}` : ''}`
      : c.kind === 'target' ? c.targets.map((t) => `${t.mode === 'level' ? t.op ?? 'ge' : t.mode}${t.mode === 'check' ? '' : `:${t.goal}${t.unit ?? ''}`}=${t.name}`).join(' + ')
        : c.kind);
  return `${one(s)}${s.due ? ` ~${s.due}` : ''}${s.split ? ` | ${s.split.map((p) => `${p.text}→${one(p.cfg)}`).join(' | ')}` : ''}`;
};
const DAILY = 'd0123456';

const KO = [
  // 한 칸의 여러 목표
  ['체지방 9% 미만 • 근육량 31kg 이상', 'lt:9%=체지방 + ge:31kg=근육량'],
  ['체지방 9% 미만 근육량 31kg 이상', 'lt:9%=체지방 + ge:31kg=근육량'],
  ['체지방 9% 미만이고 근육량 31kg 이상', 'lt:9%=체지방 + ge:31kg=근육량'],
  ['체지방 9%, 근육량 31kg', 'le:9%=체지방 + ge:31kg=근육량'],
  ['책 24권 읽기, 독서노트 12개', 'sum:24권=책 + sum:12개=독서노트'],
  ['토익 900점 · 오픽 AL', 'ge:900점=토익 + check=오픽 AL'],
  ['앱 출시 + 유료 사용자 100명', 'check=앱 출시 + ge:100명=유료 사용자'],
  ['운전면허 따기, 비자 신청', 'check=운전면허 따기 + check=비자 신청'],
  ['스쿼트 100kg · 데드 140kg · 벤치 100kg', 'ge:100kg=스쿼트 + ge:140kg=데드 + ge:100kg=벤치'],
  ['혈압 120/80 유지', 'le:120=수축기 + le:80=이완기'],
  // 나누면 안 되는 글
  ['가족, 친구와 여행 2번', 'count:2번'],
  ['화·목 필라테스', 'd24'],
  ['1,000만 원 모으기', 'count:1000만 원'],
  // 재는 값
  ['3대 500', 'ge:500kg=3대'],
  ['학점 4.0 이상', 'ge:4=학점'],
  ['월 매출 1000만원', 'ge:1000만 원=월 매출'],
  ['월매출 1억 달성', 'ge:1억 원=월매출'],
  ['인스타 팔로워 1만', 'ge:10000명=인스타 팔로워'],
  ['연봉 6000', 'ge:6000만 원=연봉'],
  ['순자산 3억', 'ge:3억 원=순자산'],
  ['공복혈당 100 이하', 'le:100=공복혈당'],
  ['허리둘레 30인치', 'le:30인치=허리둘레'],
  ['지출 월 80만원 이하', 'le:80만 원=지출'],
  ['빚 0원', 'le:0원=빚'],
  ['체중 60kg대 진입', 'lt:70kg=체중'],
  ['체중 70kg 만들기', 'to:70kg=체중'],
  ['재방문율 40% 이상', 'ge:40%=재방문율'],
  ['플랭크 3분', 'ge:3분=플랭크'],
  ['플랭크 1분 30초', 'ge:90초=플랭크'],
  ['NPS 50', 'ge:50=NPS'],
  // 0에서 쌓는 수
  ['근육량 +3kg', 'count:3kg'],
  ['몸무게 5kg 감량', 'count:5kg'],
  ['사용자 10명 인터뷰', 'count:10명'],
  ['책 24권 이상 읽기', 'count:24권'],
  ['1억 모으기', 'count:10000만 원'],
  ['1억 5천만원 모으기', 'count:15000만 원'],
  ['헬스장 200일 출석', 'count:200일'],
  // 넘지 않을 한도
  ['술 주 1회 이하', 'le:1회=술'],
  ['음주 월 2회 이하', 'le:2회=음주'],
  ['커피 하루 1잔 이하', DAILY],
  ['금연', DAILY],
  ['야식 끊기', DAILY],
  // 달마다 · 몇 주에 한 번
  ['월 1회 부모님 뵙기', 'count:12회'],
  ['한 달에 책 2권', 'count:24권'],
  ['매달 50만원 저축', 'count:600만 원/50'],
  ['분기 1회 여행', 'count:4회'],
  ['격주 등산', 'count:26회'],
  ['이틀에 한 번 러닝', 'w3'],
  ['화목 PT', 'd24'],
  ['수목 관리', null],
  // 습관이 섞이면 나눠 적을 조각
  ['주 3회 헬스 + 하루 1만보', `w3 | 주 3회 헬스→w3 | 하루 1만보→${DAILY}`],
  ['월수금 헬스, 화목 필라테스', 'd12345 | 월수금 헬스→d135 | 화목 필라테스→d24'],
  ['주 3회 운동, 체지방 15%', 'w3 | 주 3회 운동→w3 | 체지방 15%→le:15%=체지방'],
  // 마감
  ['6월까지 이사', 'once ~2027-06-30'],
  ['연말까지 운전면허 따기', 'once ~2026-12-31'],
  ['상반기 안에 앱 출시', 'once ~2027-06-30'],
  ['1/15까지 서류 제출', 'once ~2027-01-15'],
  ['2027년 2월까지 이사', 'once ~2027-02-28'],
  ['2025년 3월까지 이사', 'once'],
  ['6월까지 토익 900', 'ge:900점=토익'],
  ['12월 31일까지 책 10권', 'count:10권'],
  // 넘지 않을 한도의 여러 말투
  ['체중 70kg 안 넘기기', 'le:70kg=체중'],
  ['식비 40만원 넘기지 않기', 'le:40만 원=식비'],
  ['배달음식 월 2회로 줄이기', 'le:2회=배달음식'],
  ['술 주 1회로 줄이기', 'le:1회=술'],
  ['술 주 2일 이하', 'le:2일=술'],
  ['야근 월 20시간 이내', 'le:20시간=야근'],
  ['게임 주 5시간까지', 'le:5시간=게임'],
  ['운동 주 3회까지 늘리기', 'w3'],
  // 줄여 말한 돈 — 억 뒤의 5천은 5천만, 돈 이름 뒤의 5천 · 3백은 만 원으로
  ['1억 5천 모으기', 'count:15000만 원'],
  ['3천 모으기', 'count:3000만 원'],
  ['연봉 5천', 'ge:5000만 원=연봉'],
  ['월급 3백', 'ge:300만 원=월급'],
  ['자산 1억 5천', 'ge:1.5억 원=자산'],
  ['구독자 5천', 'ge:5000명=구독자'],
  // 주 N일 · 1일 1… · 주중 · 요일에서 요일까지
  ['주 5일 운동', 'w5'],
  ['주 5일제 회사로 이직', null],
  ['1일 1포스팅', DAILY],
  ['1일 1회 스트레칭', DAILY],
  ['5월 1일 1차 시험', null],
  ['주중 야식 금지', 'd12345'],
  ['이번 주중에 병원 가기', 'once'],
  ['월~금 운동', 'd12345'],
  ['금~일 알바', 'd056'],
  ['월요일부터 금요일까지 도시락', 'd12345'],
  // 키로 · 킬로 — 달리는 글이면 km, 몸무게면 kg
  ['몸무게 60키로 찍기', 'to:60kg=몸무게'],
  ['한강 러닝 총 300키로', 'count:300km'],
  ['러닝 300킬로', 'count:300km'],
  ['체중 3키로 빼고 러닝 시작', 'count:3kg'],
  // 세는 말 · 말로 적은 수 · 날수 · 수 없이 적은 달마다
  ['기출문제 500문제 풀기', 'count:500문제'],
  ['영화 서른 편 보기', 'count:30편'],
  ['독서 열두 권', 'count:12권'],
  ['자격증 두 개 따기', 'count:2개'],
  ['지난 작업 한곳에 모으기', null],
  ['팔굽혀펴기 1,000개', 'count:1000개'],
  ['금주 100일', 'count:100일'],
  ['매달 등산', 'count:12회'],
  ['매월 1일 가계부 정산', 'count:12회'],
  ['매달 저축 50만원', 'count:600만 원/50'],
  // 지금 값 → 목표 값 — 뒤의 수가 목표이고, 방향은 두 수에서 안다
  ['체중 70→65kg', 'le:65kg=체중'],
  ['체중 60→65kg', 'ge:65kg=체중'],
  ['체중 70kg -> 65kg 만들기', 'le:65kg=체중'],
  ['체중 70→65kg 감량', 'le:65kg=체중'],
  ['토익 700점에서 900점으로', 'ge:900점=토익'],
  ['체중 현재 70kg, 목표 65kg', 'le:65kg=체중'],
  ['체중 70→65kg 체지방 20→15%', 'le:65kg=체중 + le:15%=체지방'],
  ['체중 현재 70kg, 목표 65kg · 체지방 15% 미만', 'le:65kg=체중 + lt:15%=체지방'],
];
const JA = [
  ['体脂肪率9%未満・筋肉量31kg以上', 'lt:9%=体脂肪率 + ge:31kg=筋肉量'],
  ['本24冊・映画12本', 'sum:24冊=本 + sum:12本=映画'],
  ['血圧120/80', 'le:120=上 + le:80=下'],
  ['フォロワー1万人', 'ge:10000人=フォロワー'],
  ['年収600万円', 'ge:600万円=年収'],
  ['食費 月3万円以下', 'le:3万円=食費'],
  ['お酒は週1回まで', 'le:1回=お酒'],
  ['月に2冊読む', 'count:24冊'],
  ['毎月5万円貯金', 'count:60万円/5'],
  ['隔週で掃除', 'count:26回'],
  ['禁煙', DAILY],
  ['週3回ジム + 毎日1万歩', `w3 | 週3回ジム→w3 | 毎日1万歩→${DAILY}`],
  ['6月までに引っ越し', 'once ~2027-06-30'],
  ['体重70kg→65kg', 'le:65kg=体重'],
  ['体重を65kgから60kgに', 'le:60kg=体重'],
  ['体重 現在70kg、目標65kg', 'le:65kg=体重'],
  ['TOEIC 600点→800点', 'ge:800点=TOEIC'],
  ['年収400万→500万', 'ge:500万円=年収'],
];
const EN = [
  ['Body fat under 9% • muscle 31 kg or more', 'lt:9%=Body fat + ge:31kg=Muscle'],
  ['Read 24 books and watch 12 movies', 'sum:24books=Read + sum:12movies=Watch'],
  ['Launch the app + 100 paying users', 'check=Launch the app + ge:100=Paying users'],
  ['blood pressure 120/80', 'le:120=Systolic + le:80=Diastolic'],
  ['Net worth $100k', 'ge:100000dollars=Net worth'],
  ['save $500 a month', 'count:6000dollars/500'],
  ['read 2 books a month', 'count:24books'],
  ['drink at most twice a week', 'le:2times=Drink'],
  ['date night every other week', 'count:26times'],
  ['run every other day', 'w3'],
  ['quit smoking', DAILY],
  ['Gym 3x a week + 10k steps daily', `w3 | Gym 3x a week→w3 | 10k steps daily→${DAILY}`],
  ['Move by June', 'once ~2027-06-30'],
  ['Pass the bar by March 15, 2027', 'once ~2027-03-15'],
  ['Mon, Wed and Fri yoga', 'd135'],
  ['travel to Japan and Korea', 'once'],
  ['Body fat 18% → 12%', 'le:12%=Body fat'],
  ['Body fat from 18% to 12%', 'le:12%=Body fat'],
  ['Weight 80kg -> 75kg', 'le:75kg=Weight'],
  ['Followers 2k → 10k', 'ge:10000=Followers'],
  ['Save $1,000,000', 'count:1000000dollars'],
  // 시각은 지금 값 → 목표 값이 아니다
  ['Work from 9 to 5 only', null],
];
for (const [l, table] of [['ko', KO], ['ja', JA], ['en', EN]]) {
  test(`목표 읽기 — ${l} ${table.length}개`, () => {
    for (const [text, want] of table) assert.equal(show(text, l), want, text);
  });
}

test('한글도 가나도 없는 글은 단위를 앱의 말로 붙인다', () => {
  assert.equal(show('TOEIC 900', 'ko'), 'ge:900점=TOEIC');
  assert.equal(show('TOEIC 900', 'ja'), 'ge:900点=TOEIC');
  assert.equal(show('TOEIC 900', 'en'), 'ge:900points=TOEIC');
});

test('이름 — 목표 하나는 방향까지, 여럿이면 몇 개인지. 큰돈은 억으로 읽는다', () => {
  const label = (t, l) => suggestKind(t, l, NOW).label;
  assert.equal(label('체지방 9% 미만', 'ko'), '목표 9% 미만');
  assert.equal(label('체지방 9% 미만 • 근육량 31kg 이상', 'ko'), '목표 2개');
  assert.equal(label('1억 5천만원 모으기', 'ko'), '1억 5,000만 원 쌓기');
  assert.equal(label('1億円貯める', 'ja'), '1億円の積み上げ');
});

test('어떤 글에도 멈추거나 깨지지 않는다 — 길고 이상한 글, 구분점만, 큰 수', () => {
  const odd = ['···', '+', '/', ',,,', '1/2/3/4/5', '9% 9% 9% 9% 9% 9%', '99999999999999억', `${'가나 1% '.repeat(200)}`, '-', '~', '1.2.3', '(체지방)', '체지방 %', '월 월 월', '1억2천3백4', '0kg', '5월 32일까지', '13월까지 이사', '\uE000\uE100'];
  for (const l of ['ko', 'ja', 'en']) for (const t of odd) {
    const s = suggestKind(t, l, NOW);
    if (s?.targets) for (const x of s.targets) assert.ok(Number.isFinite(x.goal) && x.name.length <= 20, t);
  }
});
