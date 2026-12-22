// 'home' 이름공간 — 홈(수첩의 오늘 쪽), lib/home · lib/a11y의 홈 말(X-H, docs/v2/plan.md 부록 B).
// 한국어는 뽑기 전 글과 글자 하나까지 같다(tests/i18n-home.test.js).
import type { Namespace } from '../types';

export default {
  // ── 머리 ──
  settings: '설정',
  /** 머리 위 줄 — '10월 14일 수요일 · 42주차' (day는 fmt.dateLong, w는 ISO 주 번호) */
  eyebrow: ({ day, w }: { day: string; w: number }) => `${day} · ${w}주차`,

  // ── 히어로(숫자 칸 셋 + 작은 지도) ──
  heroToday: '오늘',
  heroDone: '달성',
  heroLeft: '올해 남은 날',
  /** 숫자 뒤 단위 — '24/64칸' · '78일' */
  unitCells: '칸',
  unitDays: (_: { n: number }) => '일',

  // ── 핵심 목표 + 81칸 ──
  chartHint: '만다라트를 펼쳐요',
  setGoal: '핵심 목표를 정해 주세요',
  setGoalHint: '핵심 목표 정하기',
  setGoalText: '핵심 목표를\n정해 주세요',

  // ── 저장 알림 ──
  saveFailTitle: '기록을 저장하지 못했어요',
  saveFailBody: '기기 저장 공간을 확인해 주세요. 바꾸는 대로 다시 저장해 볼게요.',
  saveFailAction: '백업 내보내기',

  // ── 한 주 돌아보기 · 이번 주 중점 ──
  ritualTitle: '한 주 돌아보기',
  ritualSub: ({ range }: { range: string }) => `${range} · 3분이면 돼요`,
  areaFallback: ({ n }: { n: number }) => `영역 ${n}`,
  actionHint: '실천 자세히 보기',

  // ── 오늘 할 일 ──
  todayTitle: '오늘 할 일',
  /** 구역 머리 오른쪽 누르는 글 — 오늘 화면으로 */
  seeAll: '전체 보기',
  openToday: '오늘 화면 열기',
  todayHeadLabel: ({ total, done }: { total: number; done: number }) => `오늘 할 일 ${total}개 중 ${done}개 했어요, 오늘 화면 열기`,
  pickMore: '실천에서 더 고르기',
  addToday: '오늘 할 일 담기',
  /** 장부 마감의 읽는 말 — 보이는 글은 today.closeLeft */
  closeLabel: ({ day, n }: { day: string; n: number }) => `${day} 하루 마감, ${n}개 중 ${n}개 했어요`,

  // ── 이번 주 正 ──
  weekTitle: '이번 주',
  weekDay: ({ day, n }: { day: string; n: number }) => `${day} ${n}번`,
  weekDayToday: ({ day, n }: { day: string; n: number }) => `${day} ${n}번, 오늘`,
  /** 할 일을 다 해 마감한 날 — 읽는 말에 덧붙인다('월요일 3번, 하루 마감') */
  weekClosed: '하루 마감',

  // ── 8개 영역 ──
  areasTitle: '8개 영역',
  areaRowLabel: ({ name, line, n }: { name: string; line: string; n: number }) => `${name}, ${line}, 8칸 중 ${n}칸 달성`,
  areaAllDone: '8칸 모두 달성했어요',
  areaNext: ({ text }: { text: string }) => `다음 · ${text}`,
  areaBlank: ({ n }: { n: number }) => `빈칸 ${n}개`,

  // ── 시작하기 ──
  guideTitle: '시작하기',
  guideProgress: ({ total, done }: { total: number; done: number }) => `${total}단계 중 ${done}단계`,
  guideFillLabel: ({ label, done, total }: { label: string; done: number; total: number }) => `${label} · ${done}/${total}`,
  guideFillSpeech: ({ label, done, total }: { label: string; done: number; total: number }) => `${label}, ${total}칸 중 ${done}칸`,
  guideStep: ({ n, text }: { n: number; text: string }) => `${n}단계 ${text}`,
  guideDone: '끝냄',
  guideNext: '다음에 할 일',
  ctaSet: '정하기',
  ctaFill: '채우기',
  ctaPick: '고르기',

  // ── 화면 읽기 한 문장(lib/a11y) ──
  /** 문장 사이 — 한국어·영어는 빈칸, 일본어는 붙여 쓴다 */
  sentSep: ' ',
  sumDate: ({ day }: { day: string }) => `${day}.`,
  sumGoal: ({ goal }: { goal: string }) => `핵심 목표, ${goal}.`,
  sumNoGoal: '핵심 목표를 아직 정하지 않았어요.',
  sumDone: ({ n }: { n: number }) => `64칸 중 ${n}칸 달성.`,
  sumNone: '오늘 할 일은 아직 없어요.',
  sumAllDone: '오늘 할 일을 다 했어요.',
  sumLeft: ({ n }: { n: number }) => `오늘 할 일 ${n}개 남았어요.`,
  todayNone: '오늘 할 일이 아직 없어요',
  todayAll: ({ total }: { total: number }) => `오늘 할 일 ${total}개를 다 했어요`,
  todayOf: ({ total, done }: { total: number; done: number }) => `오늘 할 일 ${total}개 중 ${done}개 했어요`,
  /** 히어로 '남은 날' — 지금 표가 다음 해의 표일 때(12월 15일부터 시작한 표)의 이름 '2027년 남은 날' */
  heroLeftIn: ({ y }: { y: number }) => `${y}년 남은 날`,
  /** 그때 읽는 말 — '2027년 367일 남음'(올해면 fmt.daysLeftYear) */
  leftSayIn: ({ y, n }: { y: number; n: number }) => `${y}년 ${n}일 남음`,
  /** 채우기 단계를 마친 뒤 64칸을 다 쓸 때까지 남는 한 줄 · 그 동작 · 읽는 말 */
  fillLine: ({ n }: { n: number }) => `실천 칸 채우기 · ${n}/64`,
  fillLineGo: '이어 쓰기',
  fillLineSay: ({ n }: { n: number }) => `실천 칸 채우기, 64칸 중 ${n}칸 씀, 이어 쓰기`,
  /** 8개 영역에서 아직 쓴 칸이 없는 영역 — '0/8' 대신 */
  areaWrite: '쓰기',
  areaRowWrite: ({ name, line }: { name: string; line: string }) => `${name}, ${line}, 쓰기`,
} satisfies Namespace;
