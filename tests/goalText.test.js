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
  // 주마다의 양 — 횟수는 습관, 다른 단위는 1년 쌓기(1개면 주 1회), 돈은 한 번에 넣는 만큼씩
  ['ジム週2', 'w2'],
  ['週2でジム', 'w2'],
  ['週5出社', 'w5'],
  ['週イチで掃除', 'w1'],
  ['週10回ストレッチ', DAILY],
  ['週2冊読む', 'count:104冊'],
  ['週に本を2冊読む', 'count:104冊'],
  ['週1冊読む', 'w1'],
  ['週に30km走る', 'count:1560km'],
  ['週5000円貯金', 'count:260000円/5000'],
  ['毎週2本動画を出す', 'count:104本'],
  ['ジム 3回/週', 'w3'],
  ['貯金 5万円/月', 'count:60万円/5'],
  ['月1で美容院', 'count:12回'],
  ['1週間で3冊読む', 'count:3冊'],
  ['今週3回ジム', 'count:3回'],
  // 어림수와 범위는 적은 쪽 — 쉼표와 &가 목표를 가르지 않는다
  ['週2、3回ジム', 'w2'],
  ['週2,3回ジム', 'w2'],
  ['週2・3回ジム', 'w2'],
  ['月に2、3冊読む', 'count:24冊'],
  ['月2〜3冊読む', 'count:24冊'],
  ['月1〜2回映画', 'count:12回'],
  ['本を10〜12冊読む', 'count:12冊'],
  ['TOEIC L&R 800点', 'ge:800点=TOEIC L&R'],
  ['TOEIC L&R 800点・英検準1級', 'ge:800点=TOEIC L&R + check=英検準1級'],
  // 바꾸는 만큼 — マイナス · 減 · アップ · ダウン · あと는 도달할 수준이 아니다
  ['マイナス5kg', 'count:5kg'],
  ['体重5kg減', 'count:5kg'],
  ['あと3キロ', 'count:3kg'],
  ['体重3kgアップ', 'count:3kg'],
  ['年収100万円アップ', 'count:100万円'],
  ['年収を100万円上げる', 'count:100万円'],
  ['TOEIC 100点アップ', 'count:100点'],
  ['TOEICを800点に上げる', 'ge:800点=TOEIC'],
  ['体脂肪率3%ダウン', 'count:3%'],
  ['食費を1万円減らす', 'count:1万円'],
  ['体重5kg減・体脂肪率3%ダウン', 'sum:5kg=体重 + sum:3%=体脂肪率'],
  ['体重65kg(マイナス5kg)', 'to:65kg=体重'],
  ['偏差値10アップ', null],
  ['100キロ走る', 'count:100km'],
  // 주 · 월의 상한 — 어떤 단위든
  ['残業を月20時間以内にする', 'le:20時間=残業'],
  ['外食は月1万円まで', 'le:1万円=外食'],
  ['外食は月1万まで', 'le:1万円=外食'],
  ['漫画は月5冊まで', 'le:5冊=漫画'],
  ['お酒は週2日まで', 'le:2日=お酒'],
  ['お酒を週2回に減らす', 'le:2回=お酒'],
  ['外食費を月2万円に抑える', 'le:2万円=外食費'],
  ['月3万円以内で生活する', 'le:3万円=生活する'],
  ['残業を月10時間減らす', 'count:120時間'],
  ['今月2万円まで', null],
  ['月20日までに提出', null],
  ['週1日だけ休む', 'w1'],
  ['スマホは2時間まで', DAILY],
  ['ゲームは1時間以内', DAILY],
  ['ゲームを2時間以内にクリア', 'once'],
  ['コーヒーは3杯まで', null],
  // 돈 — 円을 쓰지 않은 万
  ['貯金50万', 'count:50万円'],
  ['月5万貯金', 'count:60万円/5'],
  ['毎月1.5万円貯金', 'count:18万円/1.5'],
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
  // 지금 · 목표라는 말로 적은 두 수는 한 목표다
  ['Weight: now 80kg, goal 75kg', 'le:75kg=Weight'],
  ['Bench: currently 80kg, target 100kg', 'ge:100kg=Bench'],
  ['Now 80kg, goal 75kg', 'le:75kg=Weight'],
  ['Savings: now $3,000, goal $10,000', 'ge:10000dollars=Savings'],
  // 주마다 하는 양 — 한 해 쉰두 주로
  ['Save £50 a week', 'count:2600pounds/50'],
  ['Read 2 books a week', 'count:104books'],
  ['Read a book a week', 'w1'],
  // 기간이 적혀 있으면 그 기간만큼만
  ['Save $50 a week for 10 weeks', 'count:500dollars/50'],
  ['Publish 2 posts per week for 3 months', 'count:26posts'],
  ['Read 2 books a week for a year', 'count:104books'],
  ['Run 20-30 miles a week', 'count:1040miles'],
  // 주마다 바꾸는 몸무게는 끝을 알 수 없다
  ['Lose 1 lb a week', null],
  ['Lose 0.5 kg a week', null],
  ['Lose 1-2 lbs a week', null],
  // 넘지 않을 한도는 쌓는 수가 아니다
  ['Work no more than 40 hours a week', null],
  ['Maximum 2 drinks', null],
  ['Just 1 dessert a week', null],
  // 일정이나 시간만 적힌 조각은 나눠 적기를 권하지 않는다
  ['Practice guitar 20 min, 5x/week', 'w5'],
  ['Exercise 30 minutes, 5 days a week', 'w5'],
  ['Yoga 20 min, 3x a week', 'w3'],
  ['Gym 3x a week, 45 min', 'w3'],
  ['Read 20 pages, every day', DAILY],
  ['Walk 30 min, Mon/Wed/Fri', 'd135'],
  ['Meditate 10 min, daily', DAILY],
  ['Yoga on Mondays, Pilates on Thursdays', 'd14 | Yoga on Mondays→d1 | Pilates on Thursdays→d4'],
  ['Run 3x a week and lose 10 lbs', 'w3 | Run 3x a week→w3 | lose 10 lbs→count:10lb'],
  // 이름 — 동사만 남으면 재는 것의 이름으로, 남는 것이 없으면 빈 이름
  ['Get down to 150 lbs', 'le:150lb=Weight'],
  ['Get to 150 lbs', 'to:150lb=Weight'],
  ['Reach 150 lbs', 'to:150lb=Weight'],
  ['Get under 200 lbs', 'lt:200lb=Weight'],
  ['Weigh 70kg', 'to:70kg=Weight'],
  ['Go from 200 lbs to 180 lbs', 'le:180lb=Weight'],
  ['Drop from 190 to 170 lbs', 'le:170lb=Weight'],
  ['Get 90% on the final exam', 'ge:90%=Final exam'],
  ['Hit 10K followers on Instagram', 'ge:10000followers=Instagram followers'],
  ['Get 10,000 followers', 'ge:10000followers=Followers'],
  ['Reach 100 users for my app', 'ge:100users=App users'],
  ['Grow newsletter to 5,000 subscribers', 'ge:5000subscribers=Newsletter'],
  ['At most 1 takeaway a week', 'le:1=Takeaway'],
  ['Max 1 takeaway a week', 'le:1=Takeaway'],
  ['No more than 2 coffees', 'le:2=Coffees'],
  ['No more than 2 drinks a week', 'le:2drinks='],
  ['Do 10 pull-ups', 'ge:10=Pull-ups'],
  ['Hit 20% growth this quarter', 'ge:20%=Growth'],
  ['Gain 1,000 followers', 'ge:1000followers=Followers'],
  ['Lose weight to 70 kg', 'le:70kg=Weight'],
  ['Under 3 takeaways', 'lt:3=Takeaways'],
  ['Drop to 15%', 'le:15%='],
  // 더하는 목표의 이름은 동사 그대로
  ['Save $5,000, lose 10 lbs', 'sum:5000dollars=Save + sum:10lb=Lose'],
  ['Do 100 push-ups and 50 sit-ups', 'ge:100=Push-ups + ge:50=Sit-ups'],
  // 스톤
  ['Get to 11 stone', 'to:11stone=Weight'],
  ['Weight 12 stone', 'to:12stone=Weight'],
  ['Get to 12st', 'to:12stone=Weight'],
  ['Weigh 10 stone 7', 'to:10.5stone=Weight'],
  ['Lose 2 stone', 'count:2stone'],
  // 'spend'는 돈 표시가 있을 때만 돈이다
  ['Spend less than $400 a month on groceries', 'lt:400dollars=Spend'],
  ['Spend 12 days with my family', null],
  ['Reach 100 no-spend days', null],
  // 붙여 쓴 이름과 수
  ['TOEIC800', 'ge:800points=TOEIC'],
  ['BMI22', 'le:22=BMI'],
  // 요일로 적은 마감 · 그날 하루는 한 번
  ['Finish the course by Friday', 'once'],
  ['See the dentist next Tuesday', 'once'],
  ['Submit the report by Thursday', 'once'],
  // 마감의 여러 꼴
  ['Launch the website by end of June', 'once ~2027-06-30'],
  ['Launch by the end of June', 'once ~2027-06-30'],
  ['Finish taxes before April 15', 'once ~2027-04-15'],
  ['Finish before the end of March', 'once ~2027-03-31'],
  ['Submit the application by 1 December', 'once ~2027-12-01'],
  ['Submit the application by 1st Dec', 'once ~2027-12-01'],
  ['Book the venue by 15 March', 'once ~2027-03-15'],
  ['Submit by the 15th of March', 'once ~2027-03-15'],
  ['Launch by June 2027', 'once ~2027-06-30'],
  ['Launch by 6/30', 'once ~2027-06-30'],
  ['Launch by 6/30/2028', 'once ~2028-06-30'],
  ['Pay by 12/31', 'once ~2026-12-31'],
  ['Finish by 31/12', 'once'],
  ['Renew passport before June', 'once'],
  ['Reviewed by marketing team', null],
  ['Read 12 books by December', 'count:12books'],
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
